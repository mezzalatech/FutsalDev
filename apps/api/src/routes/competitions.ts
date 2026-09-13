import { Elysia, t } from "elysia";
import { db, competitions } from "../db";
import { eq, desc } from "drizzle-orm";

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

  return {
    ...c,
    enrolledTeamIds,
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
    async ({ body, set }) => {
      const enrolledTeamIdsStr = Array.isArray(body.enrolledTeamIds)
        ? JSON.stringify(body.enrolledTeamIds)
        : (typeof body.enrolledTeamIds === "string" ? body.enrolledTeamIds : "[]");

      const newId = body.id || `comp-${Date.now()}`;
      const insertPayload = {
        id: newId,
        title: body.title,
        season: body.season,
        ageCategory: body.ageCategory,
        format: body.format || "LEAGUE_SINGLE_ROUND",
        pointSystem: body.pointSystem || "AAFI_3_2_1_0",
        maxTeams: body.maxTeams ? Number(body.maxTeams) : 12,
        enrolledTeamIds: enrolledTeamIdsStr,
        status: body.status || "REGISTRATION_OPEN",
        startDate: body.startDate || "2026-08-01",
        endDate: body.endDate || "2026-11-30",
        venue: body.venue || "GOR Futsal Nasional",
        bannerUrl: body.bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80",
        description: body.description || "",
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
        format: t.Optional(t.String()),
        pointSystem: t.Optional(t.String()),
        maxTeams: t.Optional(t.Number()),
        enrolledTeamIds: t.Optional(t.Union([t.Array(t.String()), t.String()])),
        status: t.Optional(t.String()),
        startDate: t.Optional(t.String()),
        endDate: t.Optional(t.String()),
        venue: t.Optional(t.String()),
        bannerUrl: t.Optional(t.String()),
        description: t.Optional(t.String()),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, set }) => {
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
      if (body.format !== undefined) updatePayload.format = body.format;
      if (body.pointSystem !== undefined) updatePayload.pointSystem = body.pointSystem;
      if (body.maxTeams !== undefined) updatePayload.maxTeams = Number(body.maxTeams);
      if (body.status !== undefined) updatePayload.status = body.status;
      if (body.startDate !== undefined) updatePayload.startDate = body.startDate;
      if (body.endDate !== undefined) updatePayload.endDate = body.endDate;
      if (body.venue !== undefined) updatePayload.venue = body.venue;
      if (body.bannerUrl !== undefined) updatePayload.bannerUrl = body.bannerUrl;
      if (body.description !== undefined) updatePayload.description = body.description;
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
        format: t.Optional(t.String()),
        pointSystem: t.Optional(t.String()),
        maxTeams: t.Optional(t.Number()),
        enrolledTeamIds: t.Optional(t.Union([t.Array(t.String()), t.String()])),
        status: t.Optional(t.String()),
        startDate: t.Optional(t.String()),
        endDate: t.Optional(t.String()),
        venue: t.Optional(t.String()),
        bannerUrl: t.Optional(t.String()),
        description: t.Optional(t.String()),
      }),
    }
  )
  .delete("/:id", async ({ params, set }) => {
    const existing = await db.query.competitions.findFirst({
      where: eq(competitions.id, params.id),
    });
    if (!existing) {
      set.status = 404;
      return { success: false, message: "Kompetisi tidak ditemukan" };
    }
    await db.delete(competitions).where(eq(competitions.id, params.id));
    return { success: true, message: "Kompetisi berhasil dihapus" };
  });

