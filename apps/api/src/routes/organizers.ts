import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, organizers, competitions } from "../db";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const organizerRoutes = new Elysia({ prefix: "/api/organizers" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  // GET ALL ORGANIZERS
  .get("/", async () => {
    const list = await db.query.organizers.findMany({
      orderBy: [desc(organizers.createdAt)],
    });

    // Populate competition count for each organizer
    const allCompetitions = await db.query.competitions.findMany();
    const enriched = list.map(org => ({
      ...org,
      competitionCount: allCompetitions.filter(c => c.organizerId === org.id).length,
    }));

    return { success: true, data: enriched };
  })

  // GET ORGANIZER DETAIL
  .get("/:id", async ({ params, set }) => {
    const org = await db.query.organizers.findFirst({
      where: eq(organizers.id, params.id),
    });

    if (!org) {
      set.status = 404;
      return { success: false, message: "Penyelenggara tidak ditemukan" };
    }

    const orgCompetitions = await db.query.competitions.findMany({
      where: eq(competitions.organizerId, params.id),
    });

    return { success: true, data: { ...org, competitions: orgCompetitions } };
  })

  // CREATE ORGANIZER
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      const slug = body.slug || body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

      const newOrg = {
        id: body.id || crypto.randomUUID(),
        name: body.name,
        slug: slug,
        logoUrl: body.logoUrl || null,
        contactPerson: body.contactPerson || null,
        phone: body.phone || null,
        email: body.email || null,
        address: body.address || null,
        status: (body.status as any) || "ACTIVE",
      };

      try {
        await db.insert(organizers).values(newOrg);
        set.status = 201;
        return { success: true, message: "Penyelenggara berhasil didaftarkan", data: newOrg };
      } catch (err: any) {
        set.status = 400;
        return { success: false, message: err.message || "Gagal membuat penyelenggara" };
      }
    },
    {
      body: t.Object({
        id: t.Optional(t.String()),
        name: t.String(),
        slug: t.Optional(t.String()),
        logoUrl: t.Optional(t.String()),
        contactPerson: t.Optional(t.String()),
        phone: t.Optional(t.String()),
        email: t.Optional(t.String()),
        address: t.Optional(t.String()),
        status: t.Optional(t.String()),
      }),
    }
  )

  // UPDATE ORGANIZER
  .put(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        await db.update(organizers)
          .set({
            name: body.name,
            logoUrl: body.logoUrl,
            contactPerson: body.contactPerson,
            phone: body.phone,
            email: body.email,
            address: body.address,
            status: (body.status as any) || "ACTIVE",
          })
          .where(eq(organizers.id, params.id));

        const updated = await db.query.organizers.findFirst({
          where: eq(organizers.id, params.id),
        });

        return { success: true, message: "Data penyelenggara berhasil diperbarui", data: updated };
      } catch (err: any) {
        set.status = 400;
        return { success: false, message: err.message || "Gagal memperbarui penyelenggara" };
      }
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        logoUrl: t.Optional(t.String()),
        contactPerson: t.Optional(t.String()),
        phone: t.Optional(t.String()),
        email: t.Optional(t.String()),
        address: t.Optional(t.String()),
        status: t.Optional(t.String()),
      }),
    }
  )

  // DELETE ORGANIZER
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    try {
      await db.delete(organizers).where(eq(organizers.id, params.id));
      return { success: true, message: "Penyelenggara berhasil dihapus" };
    } catch (err: any) {
      set.status = 400;
      return { success: false, message: err.message || "Gagal menghapus penyelenggara" };
    }
  });
