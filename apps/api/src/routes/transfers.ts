import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, playerTransfers, players, teams } from "../db";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const transferRoutes = new Elysia({ prefix: "/api/transfers" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    const list = await db.query.playerTransfers.findMany({
      orderBy: [desc(playerTransfers.createdAt)],
    });
    const allPlayers = await db.query.players.findMany();
    const playerMap = new Map(allPlayers.map((p) => [p.id, p]));

    const enriched = list.map((trf) => {
      const p = playerMap.get(trf.playerId);
      return {
        ...trf,
        playerName: p?.fullName || "Atlet",
        playerPhoto: p?.photoUrl || undefined,
        jerseyNumber: p?.jerseyNumber ?? undefined,
        position: p?.position ?? undefined,
        birthDate: p?.birthDate ?? undefined,
      };
    });

    return { success: true, data: enriched };
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, [
        "SUPERADMIN",
        "ORGANIZER_ADMIN",
        "ACADEMY_ADMIN",
      ]);
      if ("error" in auth) return auth.error;

      const player = await db.query.players.findFirst({
        where: eq(players.id, body.playerId),
      });
      if (!player) {
        set.status = 404;
        return { success: false, message: "Pemain tidak ditemukan" };
      }

      const created = await db
        .insert(playerTransfers)
        .values({
          id: body.id || `trf-${Date.now()}`,
          playerId: body.playerId,
          originAcademyId: body.originAcademyId,
          originAcademyName: body.originAcademyName,
          targetAcademyId: body.targetAcademyId,
          targetAcademyName: body.targetAcademyName,
          documentDriveUrl: body.documentDriveUrl,
          transferDate: body.transferDate || new Date().toISOString().split("T")[0],
          status: "PENDING",
          notes: body.notes || "Pengajuan mutasi atlet resmi via Portal Manajer.",
        })
        .returning();

      set.status = 201;
      return {
        success: true,
        message: "Pengajuan mutasi atlet berhasil dikirim",
        data: {
          ...created[0],
          playerName: player.fullName,
          playerPhoto: player.photoUrl,
          jerseyNumber: player.jerseyNumber,
          position: player.position,
          birthDate: player.birthDate,
        },
      };
    },
    {
      body: t.Object({
        id: t.Optional(t.String()),
        playerId: t.String(),
        originAcademyId: t.String(),
        originAcademyName: t.String(),
        targetAcademyId: t.String(),
        targetAcademyName: t.String(),
        documentDriveUrl: t.String(),
        transferDate: t.Optional(t.String()),
        notes: t.Optional(t.String()),
      }),
    }
  )
  .patch(
    "/:id/status",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const existing = await db.query.playerTransfers.findFirst({
        where: eq(playerTransfers.id, params.id),
      });
      if (!existing) {
        set.status = 404;
        return { success: false, message: "Pengajuan mutasi tidak ditemukan" };
      }

      const updated = await db
        .update(playerTransfers)
        .set({
          status: body.status,
          notes: body.notes !== undefined ? body.notes : existing.notes,
        })
        .where(eq(playerTransfers.id, params.id))
        .returning();

      // Move player to matching team under target academy when approved
      if (body.status === "APPROVED") {
        const targetTeams = await db.query.teams.findMany({
          where: eq(teams.academyId, existing.targetAcademyId),
        });
        if (targetTeams.length > 0) {
          await db
            .update(players)
            .set({ teamId: targetTeams[0].id })
            .where(eq(players.id, existing.playerId));
        }
      }

      return {
        success: true,
        message: `Status mutasi diperbarui menjadi ${body.status}`,
        data: updated[0],
      };
    },
    {
      body: t.Object({
        status: t.Union([t.Literal("PENDING"), t.Literal("APPROVED"), t.Literal("REJECTED")]),
        notes: t.Optional(t.String()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    await db.delete(playerTransfers).where(eq(playerTransfers.id, params.id));
    return { success: true, message: "Data mutasi berhasil dihapus" };
  });
