import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, users, academies, organizers } from "../db";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

function sanitizeUser(u: typeof users.$inferSelect, acadName?: string, orgName?: string) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    academyId: u.academyId,
    academyName: acadName || null,
    organizerId: u.organizerId,
    organizerName: orgName || null,
    playerId: u.playerId || null,
    phone: u.phone || null,
    status: u.status,
    createdAt: u.createdAt,
  };
}

export const userRoutes = new Elysia({ prefix: "/api/users" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async ({ headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
    if ("error" in auth) return auth.error;

    const allUsers = await db.query.users.findMany({ orderBy: [desc(users.createdAt)] });
    const allAcads = await db.query.academies.findMany();
    const allOrgs = await db.query.organizers.findMany();

    const acadMap = new Map(allAcads.map((a) => [a.id, a.name]));
    const orgMap = new Map(allOrgs.map((o) => [o.id, o.name]));

    return {
      success: true,
      data: allUsers.map((u) =>
        sanitizeUser(
          u,
          u.academyId ? acadMap.get(u.academyId) : undefined,
          u.organizerId ? orgMap.get(u.organizerId) : undefined
        )
      ),
    };
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
      if ("error" in auth) return auth.error;

      const email = body.email.trim().toLowerCase();
      const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
      if (existing) {
        set.status = 400;
        return { success: false, message: "Email sudah terdaftar" };
      }

      const rawPassword = body.password?.trim() || "PaserFutsal2026!";
      const passwordHash = await Bun.password.hash(rawPassword);

      const created = await db
        .insert(users)
        .values({
          name: body.name.trim(),
          email,
          passwordHash,
          role: body.role,
          academyId: body.academyId || null,
          organizerId: body.organizerId || null,
          phone: body.phone?.trim() || null,
          status: body.status || "ACTIVE",
        })
        .returning();

      set.status = 201;
      return {
        success: true,
        message: "Pengguna baru berhasil ditambahkan",
        data: sanitizeUser(created[0]),
      };
    },
    {
      body: t.Object({
        name: t.String(),
        email: t.String(),
        password: t.Optional(t.String()),
        role: t.Union([
          t.Literal("SUPERADMIN"),
          t.Literal("ORGANIZER_ADMIN"),
          t.Literal("OPERATOR"),
          t.Literal("ACADEMY_ADMIN"),
          t.Literal("PLAYER"),
        ]),
        academyId: t.Optional(t.Union([t.String(), t.Null()])),
        organizerId: t.Optional(t.Union([t.String(), t.Null()])),
        phone: t.Optional(t.Union([t.String(), t.Null()])),
        status: t.Optional(t.Union([t.Literal("ACTIVE"), t.Literal("INACTIVE")])),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
      if ("error" in auth) return auth.error;

      const existing = await db.query.users.findFirst({ where: eq(users.id, params.id) });
      if (!existing) {
        set.status = 404;
        return { success: false, message: "Pengguna tidak ditemukan" };
      }

      const updateData: Partial<typeof users.$inferInsert> = {};
      if (body.name !== undefined) updateData.name = body.name.trim();
      if (body.email !== undefined) updateData.email = body.email.trim().toLowerCase();
      if (body.role !== undefined) updateData.role = body.role;
      if (body.academyId !== undefined) updateData.academyId = body.academyId || null;
      if (body.organizerId !== undefined) updateData.organizerId = body.organizerId || null;
      if (body.phone !== undefined) updateData.phone = body.phone?.trim() || null;
      if (body.status !== undefined) updateData.status = body.status;
      if (body.password && body.password.trim().length > 0) {
        updateData.passwordHash = await Bun.password.hash(body.password.trim());
      }

      const updated = await db.update(users).set(updateData).where(eq(users.id, params.id)).returning();
      return {
        success: true,
        message: "Data pengguna berhasil diperbarui",
        data: sanitizeUser(updated[0]),
      };
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        email: t.Optional(t.String()),
        password: t.Optional(t.String()),
        role: t.Optional(
          t.Union([
            t.Literal("SUPERADMIN"),
            t.Literal("ORGANIZER_ADMIN"),
            t.Literal("OPERATOR"),
            t.Literal("ACADEMY_ADMIN"),
            t.Literal("PLAYER"),
          ])
        ),
        academyId: t.Optional(t.Union([t.String(), t.Null()])),
        organizerId: t.Optional(t.Union([t.String(), t.Null()])),
        phone: t.Optional(t.Union([t.String(), t.Null()])),
        status: t.Optional(t.Union([t.Literal("ACTIVE"), t.Literal("INACTIVE")])),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
    if ("error" in auth) return auth.error;

    if (auth.user.id === params.id) {
      set.status = 400;
      return { success: false, message: "Tidak dapat menghapus akun sendiri yang sedang aktif" };
    }

    const existing = await db.query.users.findFirst({ where: eq(users.id, params.id) });
    if (!existing) {
      set.status = 404;
      return { success: false, message: "Pengguna tidak ditemukan" };
    }

    await db.delete(users).where(eq(users.id, params.id));
    return { success: true, message: "Pengguna berhasil dihapus" };
  });
