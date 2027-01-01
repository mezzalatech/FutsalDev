import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, academies, teams, players, teamOfficials, matches, standings } from "../db";
import { eq, desc, and, or } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const academyRoutes = new Elysia({ prefix: "/api/academies" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    const list = await db.query.academies.findMany({
      orderBy: [desc(academies.createdAt)],
    });
    return { success: true, data: list };
  })
  .get("/teams/all", async () => {
    try {
      const allTeams = await db.query.teams.findMany({
        orderBy: [desc(teams.createdAt)],
      });
      const allAcademies = await db.query.academies.findMany();

      const enriched = allTeams.map(t => {
        const acad = allAcademies.find(a => a.id === t.academyId);
        return {
          ...t,
          academyName: acad?.name || "Akademi Futsal",
          logoUrl: acad?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
          city: acad?.city || "Indonesia",
          province: acad?.province || "",
        };
      });

      return { success: true, data: enriched };
    } catch (err: any) {
      return { success: false, message: err.message, data: [] };
    }
  })
  .get("/:id", async ({ params, set }) => {
    const academy = await db.query.academies.findFirst({
      where: eq(academies.id, params.id),
    });
    if (!academy) {
      set.status = 404;
      return { success: false, message: "Akademi tidak ditemukan" };
    }
    const academyTeams = await db.query.teams.findMany({
      where: eq(teams.academyId, academy.id),
    });
    return { success: true, data: { ...academy, teams: academyTeams } };
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
      if ("error" in auth) return auth.error;

      const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const newAcademy = await db.insert(academies).values({
        name: body.name,
        slug: slug + "-" + Date.now().toString().slice(-4),
        ownerName: body.ownerName,
        phone: body.phone,
        email: body.email,
        address: body.address,
        city: body.city,
        province: body.province,
        logoUrl: body.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
        entityType: body.entityType || "ACADEMY",
        isVerified: body.isVerified ?? true,
      }).returning();

      set.status = 201;
      return {
        success: true,
        message: "Akademi baru berhasil ditambahkan",
        data: newAcademy[0],
      };
    },
    {
      body: t.Object({
        name: t.String(),
        ownerName: t.String(),
        phone: t.String(),
        email: t.String(),
        address: t.String(),
        city: t.String(),
        province: t.String(),
        logoUrl: t.Optional(t.String()),
        entityType: t.Optional(t.Union([t.Literal("ACADEMY"), t.Literal("SCHOOL"), t.Literal("CLUB")])),
        isVerified: t.Optional(t.Boolean()),
      }),
    }
  )
  .post(
    "/register",
    async ({ body, set }) => {
      const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString().slice(-4);
      const newAcademy = await db.insert(academies).values({
        name: body.name,
        slug,
        ownerName: body.ownerName,
        phone: body.phone,
        email: body.email,
        address: body.address,
        city: body.city,
        province: body.province,
        logoUrl: body.logoUrl || null,
        entityType: body.entityType || "ACADEMY",
        isVerified: false,
      }).returning();

      set.status = 201;
      return {
        success: true,
        message: "Pendaftaran berhasil diajukan, menunggu verifikasi pengurus.",
        data: newAcademy[0],
      };
    },
    {
      body: t.Object({
        name: t.String(),
        ownerName: t.String(),
        phone: t.String(),
        email: t.String(),
        address: t.String(),
        city: t.String(),
        province: t.String(),
        logoUrl: t.Optional(t.String()),
        entityType: t.Optional(t.Union([t.Literal("ACADEMY"), t.Literal("SCHOOL"), t.Literal("CLUB")])),
      }),
    }
  )
  .post(
    "/:id/teams",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;
      if (auth.user.role === "ACADEMY_ADMIN" && auth.user.academyId !== params.id) {
        set.status = 403;
        return { success: false, message: "Forbidden: Anda hanya dapat mengelola akademi Anda sendiri" };
      }

      const academy = await db.query.academies.findFirst({
        where: eq(academies.id, params.id),
      });
      if (!academy) {
        set.status = 404;
        return { success: false, message: "Akademi induk tidak ditemukan" };
      }

      const newTeam = await db.insert(teams).values({
        academyId: params.id,
        name: body.name,
        ageCategory: body.ageCategory,
        headCoach: body.headCoach,
        coachLicense: body.coachLicense || "Lisensi Level 1 Nasional",
      }).returning();

      // Automatically sync with teamOfficials table if coach name provided
      if (body.headCoach && body.headCoach.trim() !== "-" && body.headCoach.trim() !== "") {
        try {
          await db.insert(teamOfficials).values({
            teamId: newTeam[0].id,
            academyId: params.id,
            fullName: body.headCoach.trim(),
            role: "HEAD_COACH",
            license: body.coachLicense?.trim() || "Lisensi Level 1 Nasional",
            verificationStatus: "APPROVED",
            verificationNotes: "Terdaftar Otomatis dari Kelola Tim & Akademi",
          });
        } catch (syncErr) {
          console.warn("Auto-sync official failed:", syncErr);
        }
      }

      set.status = 201;
      return {
        success: true,
        message: "Tim kelompok usia berhasil ditambahkan ke akademi.",
        data: {
          ...newTeam[0],
          academyName: academy.name,
          logoUrl: academy.logoUrl,
          city: academy.city,
          province: academy.province,
        },
      };
    },
    {
      body: t.Object({
        name: t.String(),
        ageCategory: t.String(),
        headCoach: t.String(),
        coachLicense: t.Optional(t.String()),
      }),
    }
  )
  .patch("/:id", async ({ params, body, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "ACADEMY_ADMIN"]);
    if ("error" in auth) return auth.error;
    if (auth.user.role === "ACADEMY_ADMIN" && auth.user.academyId !== params.id) {
      set.status = 403;
      return { success: false, message: "Forbidden: Anda hanya dapat memperbarui akademi Anda sendiri" };
    }

    const existing = await db.query.academies.findFirst({
      where: eq(academies.id, params.id),
    });
    if (!existing) {
      set.status = 404;
      return { success: false, message: "Akademi tidak ditemukan" };
    }

    const updated = await db
      .update(academies)
      .set({
        name: body.name ?? existing.name,
        ownerName: body.ownerName ?? existing.ownerName,
        phone: body.phone ?? existing.phone,
        email: body.email ?? existing.email,
        address: body.address ?? existing.address,
        city: body.city ?? existing.city,
        province: body.province ?? existing.province,
        logoUrl: body.logoUrl !== undefined ? body.logoUrl : existing.logoUrl,
        isVerified: body.isVerified !== undefined ? body.isVerified : existing.isVerified,
      })
      .where(eq(academies.id, params.id))
      .returning();

    return { success: true, message: "Data akademi berhasil diperbarui", data: updated[0] };
  }, {
    body: t.Object({
      name: t.Optional(t.String()),
      ownerName: t.Optional(t.String()),
      phone: t.Optional(t.String()),
      email: t.Optional(t.String()),
      address: t.Optional(t.String()),
      city: t.Optional(t.String()),
      province: t.Optional(t.String()),
      logoUrl: t.Optional(t.String()),
      isVerified: t.Optional(t.Boolean()),
    }),
  })
  .patch("/teams/:teamId", async ({ params, body, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "ACADEMY_ADMIN"]);
    if ("error" in auth) return auth.error;

    const existing = await db.query.teams.findFirst({
      where: eq(teams.id, params.teamId),
    });
    if (!existing) {
      set.status = 404;
      return { success: false, message: "Tim tidak ditemukan" };
    }
    if (auth.user.role === "ACADEMY_ADMIN" && auth.user.academyId !== existing.academyId) {
      set.status = 403;
      return { success: false, message: "Forbidden: Anda hanya dapat memperbarui tim akademi Anda sendiri" };
    }

    const updated = await db
      .update(teams)
      .set({
        name: body.name ?? existing.name,
        headCoach: body.headCoach ?? existing.headCoach,
        coachLicense: body.coachLicense ?? existing.coachLicense,
        ageCategory: body.ageCategory ?? existing.ageCategory,
      })
      .where(eq(teams.id, params.teamId))
      .returning();

    // Automatically sync with teamOfficials table for this team
    if (body.headCoach !== undefined || body.coachLicense !== undefined) {
      const coachName = (body.headCoach ?? existing.headCoach)?.trim();
      const coachLicense = (body.coachLicense ?? existing.coachLicense)?.trim() || "Lisensi Level 1 Nasional";
      
      if (coachName && coachName !== "-" && coachName !== "") {
        try {
          const existingOfficial = await db.query.teamOfficials.findFirst({
            where: and(
              eq(teamOfficials.teamId, params.teamId),
              eq(teamOfficials.role, "HEAD_COACH")
            ),
          });

          if (existingOfficial) {
            await db.update(teamOfficials).set({
              fullName: coachName,
              license: coachLicense,
            }).where(eq(teamOfficials.id, existingOfficial.id));
          } else {
            await db.insert(teamOfficials).values({
              teamId: params.teamId,
              academyId: existing.academyId,
              fullName: coachName,
              role: "HEAD_COACH",
              license: coachLicense,
              verificationStatus: "APPROVED",
              verificationNotes: "Terdaftar Otomatis dari Kelola Tim & Akademi",
            });
          }
        } catch (syncErr) {
          console.warn("Auto-sync official failed on team update:", syncErr);
        }
      }
    }

    const acad = await db.query.academies.findFirst({
      where: eq(academies.id, existing.academyId),
    });

    return {
      success: true,
      message: "Data tim & pelatih berhasil diperbarui",
      data: {
        ...updated[0],
        academyName: acad?.name,
        logoUrl: acad?.logoUrl,
        city: acad?.city,
        province: acad?.province,
      },
    };
  }, {
    body: t.Object({
      name: t.Optional(t.String()),
      headCoach: t.Optional(t.String()),
      coachLicense: t.Optional(t.String()),
      ageCategory: t.Optional(t.String()),
    }),
  })
  .patch("/:id/verify", async ({ params, body, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
    if ("error" in auth) return auth.error;

    const updated = await db
      .update(academies)
      .set({ isVerified: body.isVerified })
      .where(eq(academies.id, params.id))
      .returning();
    return { success: true, data: updated[0] };
  }, {
    body: t.Object({
      isVerified: t.Boolean(),
    }),
  })
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
    if ("error" in auth) return auth.error;

    // Delete teams, players, matches, and standings under this academy
    const acadTeams = await db.query.teams.findMany({
      where: eq(teams.academyId, params.id),
    });
    for (const t of acadTeams) {
      await db.delete(players).where(eq(players.teamId, t.id));
      await db.delete(matches).where(or(eq(matches.homeTeamId, t.id), eq(matches.awayTeamId, t.id)));
      await db.delete(standings).where(eq(standings.teamId, t.id));
    }
    await db.delete(teams).where(eq(teams.academyId, params.id));
    await db.delete(academies).where(eq(academies.id, params.id));
    return { success: true, message: "Akademi dan seluruh tim/pemain/jadwal terkait berhasil dihapus" };
  })
  .delete("/teams/:teamId", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN"]);
    if ("error" in auth) return auth.error;

    await db.delete(players).where(eq(players.teamId, params.teamId));
    await db.delete(matches).where(or(eq(matches.homeTeamId, params.teamId), eq(matches.awayTeamId, params.teamId)));
    await db.delete(standings).where(eq(standings.teamId, params.teamId));
    await db.delete(teams).where(eq(teams.id, params.teamId));
    return { success: true, message: "Tim dan seluruh data jadwal/pemain terkait berhasil dihapus" };
  });

