import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, competitions, matches, matchEvents, standings } from "../db";
import { eq, desc, inArray } from "drizzle-orm";
import { getJwtSecret, requireRole, canAccessCompetition } from "../middleware/auth";

function parseCompetition(c: any) {
  let enrolledTeamIds: string[] = [];
  if (Array.isArray(c.enrolledTeamIds)) {
    enrolledTeamIds = c.enrolledTeamIds;
  } else if (typeof c.enrolledTeamIds === "string") {
    try {
      enrolledTeamIds = JSON.parse(c.enrolledTeamIds);
    } catch {
      enrolledTeamIds = [];
    }
  }

  let tieBreakerOrder: string[] = ["H2H", "GD", "GF", "FAIRPLAY"];
  if (Array.isArray(c.tieBreakerOrder)) {
    tieBreakerOrder = c.tieBreakerOrder;
  } else if (typeof c.tieBreakerOrder === "string") {
    try {
      tieBreakerOrder = JSON.parse(c.tieBreakerOrder);
    } catch {
      tieBreakerOrder = ["H2H", "GD", "GF", "FAIRPLAY"];
    }
  }

  let sponsors: any[] = [];
  const rawSponsors = c.sponsors;
  if (Array.isArray(rawSponsors)) {
    sponsors = rawSponsors;
  } else if (typeof rawSponsors === "string") {
    try {
      sponsors = JSON.parse(rawSponsors);
    } catch {
      sponsors = [];
    }
  }

  const rawCompLogo = c.competitionLogoUrl || c.competition_logo_url;
  const rawOrgName = c.organizerName || c.organizer_name;
  const rawOrgLogo = c.organizerLogoUrl || c.organizer_logo_url;

  const competitionLogoUrl = (rawCompLogo && rawCompLogo !== "competition_logo_url" && (rawCompLogo.startsWith("http") || rawCompLogo.startsWith("/")))
    ? rawCompLogo
    : "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Lambang_Kabupaten_Paser.png/240px-Lambang_Kabupaten_Paser.png";

  const organizerName = (rawOrgName && rawOrgName !== "organizer_name") ? rawOrgName : "Kreasi Event Paser";

  const organizerLogoUrl = (rawOrgLogo && rawOrgLogo !== "organizer_logo_url" && (rawOrgLogo.startsWith("http") || rawOrgLogo.startsWith("/")))
    ? rawOrgLogo
    : "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=200&auto=format&fit=crop&q=80";

  return {
    ...c,
    enrolledTeamIds,
    tieBreakerOrder,
    sponsors,
    competitionLogoUrl,
    organizerName,
    organizerLogoUrl,
    maxTeams: typeof c.maxTeams === "number" ? c.maxTeams : 12,
    pointSystem: c.pointSystem || "AAFI_3_2_1_0",
    venue: c.venue || "GOR Futsal Nasional",
    startDate: c.startDate || "2026-08-01",
    endDate: c.endDate || "2026-11-30",
    format: c.format || "LEAGUE_SINGLE_ROUND",
    status: c.status || "REGISTRATION_OPEN",
    bannerUrl: c.bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80",
    description: c.description || "",
  };
}

export const competitionRoutes = new Elysia({ prefix: "/api/competitions" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    const list = await db.query.competitions.findMany({
      orderBy: [desc(competitions.createdAt)],
    });
    return { success: true, data: list.map(parseCompetition) };
  })
  .get("/:id", async ({ params, set }) => {
    const item = await db.query.competitions.findFirst({
      where: eq(competitions.id, params.id),
    });
    if (!item) {
      set.status = 404;
      return { success: false, message: "Kompetisi tidak ditemukan" };
    }
    return { success: true, data: parseCompetition(item) };
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const enrolledTeamIdsStr = Array.isArray(body.enrolledTeamIds)
        ? JSON.stringify(body.enrolledTeamIds)
        : (typeof body.enrolledTeamIds === "string" ? body.enrolledTeamIds : "[]");

      const sponsorsStr = Array.isArray(body.sponsors)
        ? JSON.stringify(body.sponsors)
        : (typeof body.sponsors === "string" ? body.sponsors : "[]");

      const newId = body.id || `comp-${Date.now()}`;
      const insertPayload = {
        id: newId,
        title: body.title,
        season: body.season,
        ageCategory: body.ageCategory,
        schoolLevel: (body.schoolLevel as any) || null,
        format: body.format || "LEAGUE_SINGLE_ROUND",
        pointSystem: body.pointSystem || "AAFI_3_2_1_0",
        tieBreakerOrder: Array.isArray(body.tieBreakerOrder)
          ? JSON.stringify(body.tieBreakerOrder)
          : (typeof body.tieBreakerOrder === "string" ? body.tieBreakerOrder : '["H2H","GD","GF","FAIRPLAY"]'),
        maxTeams: body.maxTeams ? Number(body.maxTeams) : 12,
        enrolledTeamIds: enrolledTeamIdsStr,
        status: body.status || "REGISTRATION_OPEN",
        startDate: body.startDate || "2026-08-01",
        endDate: body.endDate || "2026-11-30",
        venue: body.venue || "GOR Futsal Nasional",
        bannerUrl: body.bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80",
        description: body.description || "",
        competitionLogoUrl: body.competitionLogoUrl || "",
        organizerName: body.organizerName || "",
        organizerLogoUrl: body.organizerLogoUrl || "",
        sponsors: sponsorsStr,
      };

      const created = await db.insert(competitions).values(insertPayload).returning();
      set.status = 201;
      return { success: true, data: parseCompetition(created[0]) };
    },
    {
      body: t.Object({
        id: t.Optional(t.String()),
        title: t.String(),
        season: t.String(),
        ageCategory: t.String(),
        schoolLevel: t.Optional(t.Union([t.Literal("SD"), t.Literal("SMP"), t.Literal("SMA"), t.Literal("KULIAH"), t.Literal("UMUM"), t.Null()])),
        format: t.Optional(t.String()),
        pointSystem: t.Optional(t.String()),
        tieBreakerOrder: t.Optional(t.Union([t.Array(t.String()), t.String()])),
        maxTeams: t.Optional(t.Number()),
        enrolledTeamIds: t.Optional(t.Union([t.Array(t.String()), t.String()])),
        status: t.Optional(t.String()),
        startDate: t.Optional(t.String()),
        endDate: t.Optional(t.String()),
        venue: t.Optional(t.String()),
        bannerUrl: t.Optional(t.String()),
        description: t.Optional(t.String()),
        competitionLogoUrl: t.Optional(t.String()),
        organizerName: t.Optional(t.String()),
        organizerLogoUrl: t.Optional(t.String()),
        sponsors: t.Optional(t.Union([t.Array(t.Any()), t.String()])),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const allowed = await canAccessCompetition(auth.user, params.id);
      if (!allowed) {
        set.status = 403;
        return { success: false, message: "Forbidden: Anda tidak memiliki akses ke kompetisi ini" };
      }

      const existing = await db.query.competitions.findFirst({
        where: eq(competitions.id, params.id),
      });
      if (!existing) {
        set.status = 404;
        return { success: false, message: "Kompetisi tidak ditemukan" };
      }

      const updatePayload: Record<string, any> = {};
      if (body.title !== undefined) updatePayload.title = body.title;
      if (body.season !== undefined) updatePayload.season = body.season;
      if (body.ageCategory !== undefined) updatePayload.ageCategory = body.ageCategory;
      if (body.schoolLevel !== undefined) updatePayload.schoolLevel = body.schoolLevel;
      if (body.format !== undefined) updatePayload.format = body.format;
      if (body.pointSystem !== undefined) updatePayload.pointSystem = body.pointSystem;
      if (body.tieBreakerOrder !== undefined) {
        updatePayload.tieBreakerOrder = Array.isArray(body.tieBreakerOrder)
          ? JSON.stringify(body.tieBreakerOrder)
          : (typeof body.tieBreakerOrder === "string" ? body.tieBreakerOrder : '["H2H","GD","GF","FAIRPLAY"]');
      }
      if (body.maxTeams !== undefined) updatePayload.maxTeams = Number(body.maxTeams);
      if (body.status !== undefined) updatePayload.status = body.status;
      if (body.startDate !== undefined) updatePayload.startDate = body.startDate;
      if (body.endDate !== undefined) updatePayload.endDate = body.endDate;
      if (body.venue !== undefined) updatePayload.venue = body.venue;
      if (body.bannerUrl !== undefined) updatePayload.bannerUrl = body.bannerUrl;
      if (body.description !== undefined) updatePayload.description = body.description;
      if (body.competitionLogoUrl !== undefined) updatePayload.competitionLogoUrl = body.competitionLogoUrl;
      if (body.organizerName !== undefined) updatePayload.organizerName = body.organizerName;
      if (body.organizerLogoUrl !== undefined) updatePayload.organizerLogoUrl = body.organizerLogoUrl;
      if (body.sponsors !== undefined) {
        updatePayload.sponsors = Array.isArray(body.sponsors)
          ? JSON.stringify(body.sponsors)
          : (typeof body.sponsors === "string" ? body.sponsors : "[]");
      }
      if (body.enrolledTeamIds !== undefined) {
        updatePayload.enrolledTeamIds = Array.isArray(body.enrolledTeamIds)
          ? JSON.stringify(body.enrolledTeamIds)
          : (typeof body.enrolledTeamIds === "string" ? body.enrolledTeamIds : "[]");
      }

      const updated = await db.update(competitions).set(updatePayload).where(eq(competitions.id, params.id)).returning();
      return { success: true, data: parseCompetition(updated[0]) };
    },
    {
      body: t.Object({
        title: t.Optional(t.String()),
        season: t.Optional(t.String()),
        ageCategory: t.Optional(t.String()),
        schoolLevel: t.Optional(t.Union([t.Literal("SD"), t.Literal("SMP"), t.Literal("SMA"), t.Literal("KULIAH"), t.Literal("UMUM"), t.Null()])),
        format: t.Optional(t.String()),
        pointSystem: t.Optional(t.String()),
        tieBreakerOrder: t.Optional(t.Union([t.Array(t.String()), t.String()])),
        maxTeams: t.Optional(t.Number()),
        enrolledTeamIds: t.Optional(t.Union([t.Array(t.String()), t.String()])),
        status: t.Optional(t.String()),
        startDate: t.Optional(t.String()),
        endDate: t.Optional(t.String()),
        venue: t.Optional(t.String()),
        bannerUrl: t.Optional(t.String()),
        description: t.Optional(t.String()),
        competitionLogoUrl: t.Optional(t.String()),
        organizerName: t.Optional(t.String()),
        organizerLogoUrl: t.Optional(t.String()),
        sponsors: t.Optional(t.Union([t.Array(t.Any()), t.String()])),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    const allowed = await canAccessCompetition(auth.user, params.id);
    if (!allowed) {
      set.status = 403;
      return { success: false, message: "Forbidden: Anda tidak memiliki akses ke kompetisi ini" };
    }

    const existing = await db.query.competitions.findFirst({
      where: eq(competitions.id, params.id),
    });
    if (!existing) {
      set.status = 404;
      return { success: false, message: "Kompetisi tidak ditemukan" };
    }

    try {
      // 1. Find all matches belonging to this competition
      const relatedMatches = await db.query.matches.findMany({
        where: eq(matches.competitionId, params.id),
      });

      const relatedMatchIds = relatedMatches.map(m => m.id);

      // 2. Delete match events
      if (relatedMatchIds.length > 0) {
        await db.delete(matchEvents).where(inArray(matchEvents.matchId, relatedMatchIds));
        // 3. Delete matches
        await db.delete(matches).where(inArray(matches.id, relatedMatchIds));
      }

      // 4. Delete standings
      await db.delete(standings).where(eq(standings.competitionId, params.id));

      // 5. Delete competition record
      await db.delete(competitions).where(eq(competitions.id, params.id));

      return { success: true, message: "Kompetisi beserta seluruh jadwal pertandingan terkait berhasil dihapus" };
    } catch (err: any) {
      console.error("Error deleting competition cascade:", err);
      // Fallback simple delete
      await db.delete(competitions).where(eq(competitions.id, params.id));
      return { success: true, message: "Kompetisi berhasil dihapus" };
    }
  });

