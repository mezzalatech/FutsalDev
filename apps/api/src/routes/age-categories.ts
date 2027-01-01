import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, ageCategories, teams, competitions } from "../db";
import { eq, asc, sql } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const ageCategoryRoutes = new Elysia({ prefix: "/api/age-categories" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    try {
      const list = await db.query.ageCategories.findMany({
        orderBy: [asc(ageCategories.sortOrder), asc(ageCategories.code)],
      });

      const allTeams = await db.query.teams.findMany();
      const allCompetitions = await db.query.competitions.findMany();

      const enriched = list.map((cat) => {
        const matchingTeams = allTeams.filter(
          (t) => t.ageCategory?.toUpperCase() === cat.code.toUpperCase()
        );
        const matchingCompetitions = allCompetitions.filter(
          (c) => c.ageCategory?.toUpperCase() === cat.code.toUpperCase()
        );

        return {
          ...cat,
          teamCount: matchingTeams.length,
          competitionCount: matchingCompetitions.length,
        };
      });

      return { success: true, data: enriched };
    } catch (err: any) {
      return { success: false, message: err.message, data: [] };
    }
  })
  .get("/:id", async ({ params, set }) => {
    try {
      const item = await db.query.ageCategories.findFirst({
        where: eq(ageCategories.id, params.id),
      });
      if (!item) {
        set.status = 404;
        return { success: false, message: "Kategori usia tidak ditemukan" };
      }
      return { success: true, data: item };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message };
    }
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const cleanCode = body.code.toUpperCase().trim().replace(/[^A-Z0-9_-]/g, "");
        if (!cleanCode) {
          set.status = 400;
          return { success: false, message: "Kode kategori usia wajib diisi (contoh: U15, U17, SENIOR)" };
        }

        const existing = await db.query.ageCategories.findFirst({
          where: eq(ageCategories.code, cleanCode),
        });

        if (existing) {
          set.status = 400;
          return { success: false, message: `Kode kategori ${cleanCode} sudah terdaftar` };
        }

        const created = await db
          .insert(ageCategories)
          .values({
            code: cleanCode,
            name: body.name.trim(),
            minAge: body.minAge ? Number(body.minAge) : null,
            maxAge: body.maxAge ? Number(body.maxAge) : null,
            birthYearMin: body.birthYearMin ? Number(body.birthYearMin) : null,
            birthYearMax: body.birthYearMax ? Number(body.birthYearMax) : null,
            description: body.description?.trim() || null,
            isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
            sortOrder: body.sortOrder ? Number(body.sortOrder) : 0,
          })
          .returning();

        return {
          success: true,
          message: "Kategori usia berhasil ditambahkan",
          data: created[0],
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal membuat kategori usia" };
      }
    },
    {
      body: t.Object({
        code: t.String(),
        name: t.String(),
        minAge: t.Optional(t.Number()),
        maxAge: t.Optional(t.Number()),
        birthYearMin: t.Optional(t.Number()),
        birthYearMax: t.Optional(t.Number()),
        description: t.Optional(t.String()),
        isActive: t.Optional(t.Boolean()),
        sortOrder: t.Optional(t.Number()),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const existing = await db.query.ageCategories.findFirst({
          where: eq(ageCategories.id, params.id),
        });

        if (!existing) {
          set.status = 404;
          return { success: false, message: "Kategori usia tidak ditemukan" };
        }

        const updateData: Record<string, any> = {};
        if (body.code !== undefined) {
          updateData.code = body.code.toUpperCase().trim().replace(/[^A-Z0-9_-]/g, "");
        }
        if (body.name !== undefined) updateData.name = body.name.trim();
        if (body.minAge !== undefined) updateData.minAge = body.minAge !== null ? Number(body.minAge) : null;
        if (body.maxAge !== undefined) updateData.maxAge = body.maxAge !== null ? Number(body.maxAge) : null;
        if (body.birthYearMin !== undefined) updateData.birthYearMin = body.birthYearMin !== null ? Number(body.birthYearMin) : null;
        if (body.birthYearMax !== undefined) updateData.birthYearMax = body.birthYearMax !== null ? Number(body.birthYearMax) : null;
        if (body.description !== undefined) updateData.description = body.description?.trim() || null;
        if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
        if (body.sortOrder !== undefined) updateData.sortOrder = Number(body.sortOrder);

        const updated = await db
          .update(ageCategories)
          .set(updateData)
          .where(eq(ageCategories.id, params.id))
          .returning();

        return {
          success: true,
          message: "Kategori usia berhasil diperbarui",
          data: updated[0],
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal memperbarui kategori usia" };
      }
    },
    {
      body: t.Object({
        code: t.Optional(t.String()),
        name: t.Optional(t.String()),
        minAge: t.Optional(t.Union([t.Number(), t.Null()])),
        maxAge: t.Optional(t.Union([t.Number(), t.Null()])),
        birthYearMin: t.Optional(t.Union([t.Number(), t.Null()])),
        birthYearMax: t.Optional(t.Union([t.Number(), t.Null()])),
        description: t.Optional(t.Union([t.String(), t.Null()])),
        isActive: t.Optional(t.Boolean()),
        sortOrder: t.Optional(t.Number()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    try {
      const item = await db.query.ageCategories.findFirst({
        where: eq(ageCategories.id, params.id),
      });

      if (!item) {
        set.status = 404;
        return { success: false, message: "Kategori usia tidak ditemukan" };
      }

      await db.delete(ageCategories).where(eq(ageCategories.id, params.id));

      return {
        success: true,
        message: `Kategori usia ${item.name} (${item.code}) berhasil dihapus`,
      };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message || "Gagal menghapus kategori usia" };
    }
  });
