import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, competitionRosters, competitions, teams, academies, players } from "../db";
import { eq, and, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";
import { checkAgeEligibility, isValidAssetUrl } from "./players";

export type SchoolLevel = "SD" | "SMP" | "SMA" | "KULIAH" | "UMUM";

export const SCHOOL_LEVEL_RANK: Record<SchoolLevel, number> = {
  SD: 1,
  SMP: 2,
  SMA: 3,
  KULIAH: 4,
  UMUM: 5,
};

export function canProgressSchoolLevel(
  currentLevel: string | null | undefined,
  nextLevel: string | null | undefined
): boolean {
  if (!currentLevel || !nextLevel) return true;
  const fromRank = SCHOOL_LEVEL_RANK[currentLevel as SchoolLevel];
  const toRank = SCHOOL_LEVEL_RANK[nextLevel as SchoolLevel];
  if (!fromRank || !toRank) return true;
  return toRank >= fromRank;
}

async function enrichRosters(rows: (typeof competitionRosters.$inferSelect)[]) {
  const [allComps, allTeams, allAcads, allPlayers] = await Promise.all([
    db.query.competitions.findMany(),
    db.query.teams.findMany(),
    db.query.academies.findMany(),
    db.query.players.findMany(),
  ]);
  const compMap = new Map(allComps.map((c) => [c.id, c]));
  const teamMap = new Map(allTeams.map((tm) => [tm.id, tm]));
  const acadMap = new Map(allAcads.map((a) => [a.id, a]));
  const playerMap = new Map(allPlayers.map((p) => [p.id, p]));

  return rows.map((r) => {
    const comp = compMap.get(r.competitionId);
    const team = teamMap.get(r.teamId);
    const acad = team ? acadMap.get(team.academyId) : undefined;
    const player = playerMap.get(r.playerId);
    return {
      ...r,
      competitionTitle: comp?.title || "Kompetisi",
      competitionSeason: comp?.season || "",
      competitionAgeCategory: comp?.ageCategory || "",
      competitionSchoolLevel: comp?.schoolLevel || null,
      teamName: team?.name || "Tim",
      schoolName: acad?.name || team?.name || "",
      entityType: acad?.entityType || "ACADEMY",
      playerName: player?.fullName || "Pemain",
      playerNisn: player?.nisn || null,
      playerBirthDate: player?.birthDate || "",
    };
  });
}

const schoolLevelSchema = t.Union([
  t.Literal("SD"),
  t.Literal("SMP"),
  t.Literal("SMA"),
  t.Literal("KULIAH"),
  t.Literal("UMUM"),
]);

export const competitionRosterRoutes = new Elysia({ prefix: "/api/competition-rosters" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/me", async ({ headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["PLAYER"]);
    if ("error" in auth) return auth.error;
    if (!auth.user.playerId) return { success: true, data: [] };

    const rows = await db.query.competitionRosters.findMany({
      where: eq(competitionRosters.playerId, auth.user.playerId),
      orderBy: [desc(competitionRosters.createdAt)],
    });
    return { success: true, data: await enrichRosters(rows) };
  })
  .get("/pending", async ({ headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    const rows = await db.query.competitionRosters.findMany({
      orderBy: [desc(competitionRosters.createdAt)],
    });
    return { success: true, data: await enrichRosters(rows) };
  })
  .get("/competition/:competitionId", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
    if ("error" in auth) return auth.error;

    const rows = await db.query.competitionRosters.findMany({
      where: eq(competitionRosters.competitionId, params.competitionId),
      orderBy: [desc(competitionRosters.createdAt)],
    });
    return { success: true, data: await enrichRosters(rows) };
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["PLAYER", "SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const targetPlayerId = auth.user.role === "PLAYER" ? auth.user.playerId : body.playerId;
      if (!targetPlayerId) {
        set.status = 400;
        return { success: false, message: "ID pemain tidak ditemukan" };
      }

      const [player, comp, team] = await Promise.all([
        db.query.players.findFirst({ where: eq(players.id, targetPlayerId) }),
        db.query.competitions.findFirst({ where: eq(competitions.id, body.competitionId) }),
        db.query.teams.findFirst({ where: eq(teams.id, body.teamId) }),
      ]);

      if (!player) {
        set.status = 404;
        return { success: false, message: "Profil pemain tidak ditemukan" };
      }
      if (!comp) {
        set.status = 404;
        return { success: false, message: "Kompetisi/turnamen tidak ditemukan" };
      }
      if (!team) {
        set.status = 404;
        return { success: false, message: "Tim peserta tidak ditemukan" };
      }

      if (body.supportingDocUrl && !isValidAssetUrl(body.supportingDocUrl, false)) {
        set.status = 400;
        return { success: false, message: "Tautan surat keterangan / kartu pelajar harus berupa URL https:// yang valid" };
      }

      // 1. Prevent playing for 2 teams/schools in the same competition
      const existing = await db.query.competitionRosters.findFirst({
        where: and(
          eq(competitionRosters.competitionId, comp.id),
          eq(competitionRosters.playerId, player.id)
        ),
      });
      if (existing) {
        set.status = 409;
        return {
          success: false,
          message: "Pemain sudah terdaftar pada turnamen ini dan tidak dapat membela dua tim/sekolah berbeda.",
        };
      }

      // 2. Validate age eligibility against competition category
      const ageCheck = checkAgeEligibility(player.birthDate, comp.ageCategory || "U16");
      if (!ageCheck.eligible) {
        set.status = 400;
        return { success: false, error: "AGE_INELIGIBLE", message: ageCheck.message };
      }

      // 3. Validate school level progression & competition level match
      const effectiveLevel = (body.schoolLevel || player.schoolLevel || null) as SchoolLevel | null;
      if (auth.user.role === "PLAYER" && player.schoolLevel && effectiveLevel && !canProgressSchoolLevel(player.schoolLevel, effectiveLevel)) {
        set.status = 400;
        return {
          success: false,
          error: "SCHOOL_LEVEL_DOWNGRADE",
          message: `Jenjang sekolah tidak dapat diturunkan dari ${player.schoolLevel} ke ${effectiveLevel}. Hubungi Superadmin jika ada kesalahan data.`,
        };
      }
      if (comp.schoolLevel && effectiveLevel && comp.schoolLevel !== effectiveLevel) {
        set.status = 400;
        return {
          success: false,
          error: "SCHOOL_LEVEL_MISMATCH",
          message: `Turnamen ini khusus jenjang ${comp.schoolLevel}, sedangkan jenjang pemain tercatat sebagai ${effectiveLevel}.`,
        };
      }
      if (comp.schoolLevel && !effectiveLevel) {
        set.status = 400;
        return {
          success: false,
          message: `Turnamen ini khusus jenjang ${comp.schoolLevel}. Pilih jenjang sekolah Anda terlebih dahulu.`,
        };
      }

      const canAutoApprove = auth.user.role === "SUPERADMIN" || auth.user.role === "ORGANIZER_ADMIN";
      const inserted = await db
        .insert(competitionRosters)
        .values({
          competitionId: comp.id,
          teamId: team.id,
          playerId: player.id,
          jerseyNumber: Number(body.jerseyNumber || player.jerseyNumber || 10),
          schoolLevel: effectiveLevel,
          supportingDocUrl: body.supportingDocUrl?.trim() || null,
          status: canAutoApprove ? "APPROVED" : "PENDING",
          notes: body.notes?.trim() || "Pendaftaran roster turnamen — menunggu verifikasi admin/panpel.",
        })
        .returning();

      const enriched = await enrichRosters(inserted);
      set.status = 201;
      return {
        success: true,
        message: canAutoApprove
          ? "Pemain berhasil didaftarkan dan disetujui pada turnamen."
          : "Pendaftaran turnamen berhasil dikirim! Menunggu verifikasi panpel/admin.",
        data: enriched[0],
      };
    },
    {
      body: t.Object({
        competitionId: t.String(),
        teamId: t.String(),
        playerId: t.Optional(t.String()),
        jerseyNumber: t.Optional(t.Number()),
        schoolLevel: t.Optional(schoolLevelSchema),
        supportingDocUrl: t.Optional(t.String()),
        notes: t.Optional(t.String()),
      }),
    }
  )
  .patch(
    "/:id/verify",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const existing = await db.query.competitionRosters.findFirst({
        where: eq(competitionRosters.id, params.id),
      });
      if (!existing) {
        set.status = 404;
        return { success: false, message: "Data pendaftaran turnamen tidak ditemukan" };
      }

      const updated = await db
        .update(competitionRosters)
        .set({
          status: body.status,
          notes: body.notes !== undefined ? body.notes : existing.notes,
        })
        .where(eq(competitionRosters.id, params.id))
        .returning();

      const enriched = await enrichRosters(updated);
      return {
        success: true,
        message: `Status roster turnamen diperbarui menjadi ${body.status}`,
        data: enriched[0],
      };
    },
    {
      body: t.Object({
        status: t.Union([t.Literal("PENDING"), t.Literal("APPROVED"), t.Literal("REJECTED")]),
        notes: t.Optional(t.String()),
      }),
    }
  );
