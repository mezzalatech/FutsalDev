import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, users, academies, teams, players } from "../db";
import { eq } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";
import { checkAgeEligibility, isValidAssetUrl } from "./players";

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
        playerId: user.playerId,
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
            playerId: user.playerId,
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
  })
  .post(
    "/register-player",
    async ({ body, jwt, set }) => {
      const email = body.email.trim().toLowerCase();
      const existingEmail = await db.query.users.findFirst({ where: eq(users.email, email) });
      if (existingEmail) {
        set.status = 409;
        return { success: false, message: "Email sudah terdaftar. Silakan masuk melalui halaman login." };
      }

      if (!body.password || body.password.length < 6) {
        set.status = 400;
        return { success: false, message: "Kata sandi minimal 6 karakter" };
      }

      const team = await db.query.teams.findFirst({ where: eq(teams.id, body.teamId) });
      if (!team) {
        set.status = 400;
        return { success: false, message: "Tim / kategori usia yang dipilih tidak ditemukan" };
      }

      const nisn = body.nisn?.trim() || null;
      if (nisn) {
        const existingNisn = await db.query.players.findFirst({ where: eq(players.nisn, nisn) });
        if (existingNisn) {
          set.status = 409;
          return { success: false, message: "NISN ini sudah terdaftar atas nama pemain lain" };
        }
      }

      const ageCheck = checkAgeEligibility(body.birthDate, team.ageCategory || "U16");
      if (!ageCheck.eligible) {
        set.status = 400;
        return { success: false, error: "AGE_INELIGIBLE", message: ageCheck.message };
      }

      const urlFields = [
        { label: "Foto", value: body.photoUrl, allowWebpData: true },
        { label: "Dokumen Google Drive", value: body.documentDriveUrl, allowWebpData: false },
        { label: "Akte Kelahiran", value: body.documentAkteUrl, allowWebpData: false },
        { label: "Kartu Keluarga", value: body.documentKkUrl, allowWebpData: false },
        { label: "Bukti NISN", value: body.documentNisnUrl, allowWebpData: false },
      ];
      for (const f of urlFields) {
        if (f.value && !isValidAssetUrl(f.value, f.allowWebpData)) {
          set.status = 400;
          return {
            success: false,
            message: `${f.label} tidak valid. Gunakan tautan https:// atau kompres foto ke WebP kecil (≤ 100 KB).`,
          };
        }
      }

      const createdPlayer = await db
        .insert(players)
        .values({
          teamId: team.id,
          fullName: body.fullName.trim(),
          nickname: body.nickname?.trim() || body.fullName.trim().split(" ")[0],
          nisn,
          birthPlace: body.birthPlace.trim(),
          birthDate: body.birthDate.trim(),
          jerseyNumber: Number(body.jerseyNumber),
          position: body.position,
          photoUrl: body.photoUrl?.trim() || null,
          documentDriveUrl: body.documentDriveUrl?.trim() || null,
          documentAkteUrl: body.documentAkteUrl?.trim() || null,
          documentKkUrl: body.documentKkUrl?.trim() || null,
          documentNisnUrl: body.documentNisnUrl?.trim() || null,
          schoolLevel: body.schoolLevel || null,
          currentSchoolId: body.currentSchoolId || null,
          verificationStatus: "PENDING",
          verificationNotes: "Registrasi mandiri oleh pemain — menunggu verifikasi admin/panpel.",
        })
        .returning();

      const player = createdPlayer[0];
      let createdUser;
      try {
        const passwordHash = await Bun.password.hash(body.password);
        const rows = await db
          .insert(users)
          .values({
            name: body.fullName.trim(),
            email,
            passwordHash,
            role: "PLAYER",
            academyId: team.academyId,
            playerId: player.id,
            phone: body.phone?.trim() || null,
            status: "ACTIVE",
          })
          .returning();
        createdUser = rows[0];
      } catch (err) {
        await db.delete(players).where(eq(players.id, player.id));
        throw err;
      }

      const acad = await db.query.academies.findFirst({ where: eq(academies.id, team.academyId) });
      const token = await jwt.sign({
        id: createdUser.id,
        email: createdUser.email,
        name: createdUser.name,
        role: "PLAYER",
        academyId: team.academyId,
        academyName: acad?.name,
        organizerId: null,
        playerId: player.id,
      });

      set.status = 201;
      return {
        success: true,
        message: "Pendaftaran akun pemain berhasil! Data Anda sedang menunggu verifikasi admin.",
        data: {
          token,
          user: {
            id: createdUser.id,
            name: createdUser.name,
            email: createdUser.email,
            role: "PLAYER",
            academyId: team.academyId,
            academyName: acad?.name,
            organizerId: null,
            playerId: player.id,
          },
          player: {
            ...player,
            teamName: team.name,
            academyName: acad?.name || "",
          },
        },
      };
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
        phone: t.Optional(t.String()),
        teamId: t.String(),
        fullName: t.String(),
        nickname: t.Optional(t.String()),
        nisn: t.Optional(t.String()),
        birthPlace: t.String(),
        birthDate: t.String(),
        jerseyNumber: t.Number(),
        position: t.Union([t.Literal("GK"), t.Literal("ANCHOR"), t.Literal("FLANK"), t.Literal("PIVOT")]),
        schoolLevel: t.Optional(t.Union([t.Literal("SD"), t.Literal("SMP"), t.Literal("SMA"), t.Literal("KULIAH"), t.Literal("UMUM")])),
        currentSchoolId: t.Optional(t.String()),
        photoUrl: t.Optional(t.String()),
        documentDriveUrl: t.Optional(t.String()),
        documentAkteUrl: t.Optional(t.String()),
        documentKkUrl: t.Optional(t.String()),
        documentNisnUrl: t.Optional(t.String()),
      }),
    }
  );
