import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, coachLicenses, teams } from "../db";
import { eq, asc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const coachLicenseRoutes = new Elysia({ prefix: "/api/coach-licenses" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    try {
      const list = await db.query.coachLicenses.findMany({
        orderBy: [asc(coachLicenses.sortOrder), asc(coachLicenses.name)],
      });

      const allTeams = await db.query.teams.findMany();

      const enriched = list.map((lic) => {
        const matchingTeams = allTeams.filter(
          (t) =>
            t.coachLicense?.toLowerCase().trim() === lic.name.toLowerCase().trim() ||
            t.coachLicense?.toLowerCase().trim() === lic.code.toLowerCase().trim()
        );

        return {
          ...lic,
          coachCount: matchingTeams.length,
        };
      });

      return { success: true, data: enriched };
    } catch (err: any) {
      return { success: false, message: err.message, data: [] };
    }
  })
  .get("/:id", async ({ params, set }) => {
    try {
      const item = await db.query.coachLicenses.findFirst({
        where: eq(coachLicenses.id, params.id),
      });
      if (!item) {
        set.status = 404;
        return { success: false, message: "Lisensi kepelatihan tidak ditemukan" };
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
          return { success: false, message: "Kode lisensi wajib diisi" };
        }

        const existing = await db.query.coachLicenses.findFirst({
          where: eq(coachLicenses.code, cleanCode),
        });

        if (existing) {
          set.status = 400;
          return { success: false, message: `Kode lisensi ${cleanCode} sudah terdaftar` };
        }

        const created = await db
          .insert(coachLicenses)
          .values({
            code: cleanCode,
            name: body.name.trim(),
            issuingOrganization: body.issuingOrganization?.trim() || "PSSI / FFI",
            levelGrade: body.levelGrade?.trim() || null,
            description: body.description?.trim() || null,
            isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
            sortOrder: body.sortOrder ? Number(body.sortOrder) : 0,
          })
          .returning();

        return {
          success: true,
          message: "Lisensi kepelatihan berhasil ditambahkan",
          data: created[0],
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal membuat lisensi kepelatihan" };
      }
    },
    {
      body: t.Object({
        code: t.String(),
        name: t.String(),
        issuingOrganization: t.Optional(t.String()),
        levelGrade: t.Optional(t.String()),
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
        const existing = await db.query.coachLicenses.findFirst({
          where: eq(coachLicenses.id, params.id),
        });

        if (!existing) {
          set.status = 404;
          return { success: false, message: "Lisensi kepelatihan tidak ditemukan" };
        }

        const updateData: Record<string, any> = {};
        if (body.code !== undefined) {
          updateData.code = body.code.toUpperCase().trim().replace(/[^A-Z0-9_-]/g, "");
        }
        if (body.name !== undefined) updateData.name = body.name.trim();
        if (body.issuingOrganization !== undefined) updateData.issuingOrganization = body.issuingOrganization.trim();
        if (body.levelGrade !== undefined) updateData.levelGrade = body.levelGrade?.trim() || null;
        if (body.description !== undefined) updateData.description = body.description?.trim() || null;
        if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
        if (body.sortOrder !== undefined) updateData.sortOrder = Number(body.sortOrder);

        const updated = await db
          .update(coachLicenses)
          .set(updateData)
          .where(eq(coachLicenses.id, params.id))
          .returning();

        return {
          success: true,
          message: "Lisensi kepelatihan berhasil diperbarui",
          data: updated[0],
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal memperbarui lisensi kepelatihan" };
      }
    },
    {
      body: t.Object({
        code: t.Optional(t.String()),
        name: t.Optional(t.String()),
        issuingOrganization: t.Optional(t.String()),
        levelGrade: t.Optional(t.Union([t.String(), t.Null()])),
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
      const item = await db.query.coachLicenses.findFirst({
        where: eq(coachLicenses.id, params.id),
      });

      if (!item) {
        set.status = 404;
        return { success: false, message: "Lisensi kepelatihan tidak ditemukan" };
      }

      await db.delete(coachLicenses).where(eq(coachLicenses.id, params.id));

      return {
        success: true,
        message: `Lisensi kepelatihan ${item.name} berhasil dihapus`,
      };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message || "Gagal menghapus lisensi kepelatihan" };
    }
  });
