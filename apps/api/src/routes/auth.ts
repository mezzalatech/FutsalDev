import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, users, academies } from "../db";
import { eq } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const authRoutes = new Elysia({ prefix: "/api/auth" })
  .use(
    jwt({
      name: "jwt",
      secret: getJwtSecret(),
    })
  )
  .post(
    "/login",
    async ({ body, jwt, set }) => {
      const email = body.email.trim().toLowerCase();
      const { password } = body;
      const user = await db.query.users.findFirst({
        where: eq(users.email, email),
      });

      if (!user || user.status === "INACTIVE") {
        set.status = 401;
        return { success: false, message: "Email atau kata sandi tidak sesuai" };
      }

      const validPassword = await Bun.password.verify(password, user.passwordHash);
      if (!validPassword) {
        set.status = 401;
        return { success: false, message: "Email atau kata sandi tidak sesuai" };
      }

      let academyName = undefined;
      if (user.academyId) {
        const acad = await db.query.academies.findFirst({
          where: eq(academies.id, user.academyId),
        });
        academyName = acad?.name;
      }

      const token = await jwt.sign({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        academyId: user.academyId,
        academyName,
        organizerId: user.organizerId,
      });

      return {
        success: true,
        message: `Selamat datang, ${user.name}!`,
        data: {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            academyId: user.academyId,
            academyName,
            organizerId: user.organizerId,
          },
        },
      };
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
      }),
    }
  )
  .post(
    "/register",
    async ({ body, jwt, set }) => {
      const email = body.email.trim().toLowerCase();
      const existing = await db.query.users.findFirst({
        where: eq(users.email, email),
      });

      if (existing) {
        set.status = 400;
        return { success: false, message: "Email sudah terdaftar" };
      }

      if (!body.password || body.password.length < 6) {
        set.status = 400;
        return { success: false, message: "Kata sandi minimal 6 karakter" };
      }

      // 1. Create Academy
      const slug = body.academyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString().slice(-4);
      const newAcademy = await db.insert(academies).values({
        name: body.academyName,
        slug,
        ownerName: body.name,
        phone: body.phone,
        email,
        address: body.city,
        city: body.city,
        province: body.province,
        logoUrl: body.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
        isVerified: false,
      }).returning();

      // 2. Create User Manager with hashed password
      const passwordHash = await Bun.password.hash(body.password);
      const newUser = await db.insert(users).values({
        name: body.name,
        email,
        passwordHash,
        role: "ACADEMY_ADMIN",
        academyId: newAcademy[0].id,
        phone: body.phone,
        status: "ACTIVE",
      }).returning();

      const token = await jwt.sign({
        id: newUser[0].id,
        email: newUser[0].email,
        name: newUser[0].name,
        role: newUser[0].role,
        academyId: newAcademy[0].id,
        academyName: newAcademy[0].name,
        organizerId: null,
      });

      set.status = 201;
      return {
        success: true,
        message: "Pendaftaran manajer dan akademi berhasil!",
        data: {
          token,
          user: {
            id: newUser[0].id,
            name: newUser[0].name,
            email: newUser[0].email,
            role: newUser[0].role,
            academyId: newAcademy[0].id,
            academyName: newAcademy[0].name,
            organizerId: null,
          },
        },
      };
    },
    {
      body: t.Object({
        name: t.String(),
        email: t.String(),
        password: t.String(),
        academyName: t.String(),
        phone: t.String(),
        city: t.String(),
        province: t.String(),
        logoUrl: t.Optional(t.String()),
      }),
    }
  )
  .get("/me", async ({ jwt, headers, set }) => {
    const authHeader = headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      set.status = 401;
      return { success: false, message: "Unauthorized" };
    }
    const token = authHeader.replace("Bearer ", "");
    const payload = await jwt.verify(token);
    if (!payload) {
      set.status = 401;
      return { success: false, message: "Token kedaluwarsa atau tidak valid" };
    }
    return { success: true, user: payload };
  })
  .get("/club-accounts", async ({ headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    const clubUsers = await db.query.users.findMany({
      where: eq(users.role, "ACADEMY_ADMIN"),
    });
    const allAcademies = await db.query.academies.findMany();
    const acadMap = new Map(allAcademies.map(a => [a.id, a]));

    const accounts = clubUsers.map(u => {
      const acad = u.academyId ? acadMap.get(u.academyId) : undefined;
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        academyId: u.academyId,
        academyName: acad?.name || u.name,
        logoUrl: acad?.logoUrl,
        city: acad?.city,
        status: u.status,
      };
    });

    return { success: true, data: accounts };
  });
