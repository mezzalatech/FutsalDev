import { Elysia, t } from "elysia";
import { db, competitionMembers, users, competitions } from "../db";
import { eq, and, desc } from "drizzle-orm";

export const competitionMemberRoutes = new Elysia({ prefix: "/api/competition-members" })
  // GET ALL MEMBERS FOR A COMPETITION
  .get("/competition/:competitionId", async ({ params }) => {
    const list = await db.query.competitionMembers.findMany({
      where: eq(competitionMembers.competitionId, params.competitionId),
      orderBy: [desc(competitionMembers.grantedAt)],
    });

    const allUsers = await db.query.users.findMany();
    const userMap = new Map(allUsers.map(u => [u.id, u]));

    const enriched = list.map(m => {
      const u = userMap.get(m.userId);
      return {
        ...m,
        userName: u?.name || "Petugas",
        userEmail: u?.email || "-",
        globalRole: u?.role || "OPERATOR",
      };
    });

    return { success: true, data: enriched };
  })

  // GET COMPETITIONS ASSIGNED TO A USER (For Operator/EO dashboard)
  .get("/user/:userId", async ({ params }) => {
    const assignments = await db.query.competitionMembers.findMany({
      where: eq(competitionMembers.userId, params.userId),
    });

    const allCompetitions = await db.query.competitions.findMany();
    const compMap = new Map(allCompetitions.map(c => [c.id, c]));

    const enriched = assignments.map(a => ({
      ...a,
      competition: compMap.get(a.competitionId),
    }));

    return { success: true, data: enriched };
  })

  // ASSIGN MEMBER / OPERATOR TO COMPETITION
  .post(
    "/",
    async ({ body, set }) => {
      // Check if already assigned
      const existing = await db.query.competitionMembers.findFirst({
        where: and(
          eq(competitionMembers.competitionId, body.competitionId),
          eq(competitionMembers.userId, body.userId)
        ),
      });

      if (existing) {
        // Update role if already exists
        await db.update(competitionMembers)
          .set({
            role: (body.role as any) || "MATCH_OPERATOR",
            expiresAt: body.expiresAt || null,
          })
          .where(eq(competitionMembers.id, existing.id));

        return { success: true, message: "Hak akses panitia diperbarui", data: { ...existing, role: body.role } };
      }

      const newMember = {
        id: crypto.randomUUID(),
        competitionId: body.competitionId,
        userId: body.userId,
        role: (body.role as any) || "MATCH_OPERATOR",
        expiresAt: body.expiresAt || null,
      };

      try {
        await db.insert(competitionMembers).values(newMember);
        set.status = 201;
        return { success: true, message: "Panitia / Operator berhasil ditugaskan ke turnamen", data: newMember };
      } catch (err: any) {
        set.status = 400;
        return { success: false, message: err.message || "Gagal menugaskan panitia" };
      }
    },
    {
      body: t.Object({
        competitionId: t.String(),
        userId: t.String(),
        role: t.Optional(t.String()),
        expiresAt: t.Optional(t.String()),
      }),
    }
  )

  // REMOVE MEMBER / REVOKE ACCESS
  .delete("/:id", async ({ params, set }) => {
    try {
      await db.delete(competitionMembers).where(eq(competitionMembers.id, params.id));
      return { success: true, message: "Hak akses panitia berhasil dicabut" };
    } catch (err: any) {
      set.status = 400;
      return { success: false, message: err.message || "Gagal mencabut hak akses" };
    }
  });
