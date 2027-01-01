import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db } from "../db";
import { disciplinaryActions, players } from "../db/schema";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const disciplinaryRoutes = new Elysia({ prefix: "/api/disciplinary" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    try {
      const records = await db
        .select({
          id: disciplinaryActions.id,
          playerId: disciplinaryActions.playerId,
          matchId: disciplinaryActions.matchId,
          playerName: players.fullName,
          jerseyNumber: players.jerseyNumber,
          cardType: disciplinaryActions.cardType,
          minute: disciplinaryActions.minute,
          reason: disciplinaryActions.reason,
          banMatchesCount: disciplinaryActions.banMatchesCount,
          banStatus: disciplinaryActions.banStatus,
          createdAt: disciplinaryActions.createdAt,
        })
        .from(disciplinaryActions)
        .leftJoin(players, eq(disciplinaryActions.playerId, players.id))
        .orderBy(desc(disciplinaryActions.createdAt));

      return {
        success: true,
        data: records,
      };
    } catch {
      return {
        success: true,
        data: [],
      };
    }
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
      if ("error" in auth) return auth.error;

      try {
        const insertId = body.id || crypto.randomUUID();
        const newRecord = {
          id: insertId,
          playerId: body.playerId,
          matchId: body.matchId || null,
          cardType: body.cardType as "YELLOW" | "RED" | "DISQUALIFICATION",
          minute: body.minute,
          reason: body.reason,
          banMatchesCount: body.banMatchesCount || 0,
          banStatus: (body.banStatus || "ACTIVE") as "ACTIVE" | "SERVED" | "APPEALED",
        };

        await db.insert(disciplinaryActions).values(newRecord);
        set.status = 201;
        return {
          success: true,
          message: "Catatan pelanggaran & kartu berhasil ditambahkan",
          data: newRecord,
        };
      } catch (err: any) {
        set.status = 500;
        return {
          success: false,
          message: "Gagal menyimpan sanksi disiplin: " + err.message,
        };
      }
    },
    {
      body: t.Object({
        id: t.Optional(t.String()),
        playerId: t.String(),
        matchId: t.Optional(t.String()),
        cardType: t.String(),
        minute: t.Number(),
        reason: t.String(),
        banMatchesCount: t.Optional(t.Number()),
        banStatus: t.Optional(t.String()),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
      if ("error" in auth) return auth.error;

      try {
        const updateData: any = {};
        if (body.banStatus !== undefined) updateData.banStatus = body.banStatus;
        if (body.banMatchesCount !== undefined) updateData.banMatchesCount = Number(body.banMatchesCount);
        if (body.reason !== undefined) updateData.reason = body.reason;

        const updated = await db
          .update(disciplinaryActions)
          .set(updateData)
          .where(eq(disciplinaryActions.id, params.id))
          .returning();

        return { success: true, message: "Status sanksi disiplin diperbarui", data: updated[0] };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message };
      }
    },
    {
      body: t.Object({
        banStatus: t.Optional(t.String()),
        banMatchesCount: t.Optional(t.Number()),
        reason: t.Optional(t.String()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
    if ("error" in auth) return auth.error;

    try {
      await db.delete(disciplinaryActions).where(eq(disciplinaryActions.id, params.id));
      return { success: true, message: "Catatan disiplin berhasil dihapus", id: params.id };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message };
    }
  });
