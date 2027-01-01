import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, teamOfficials, teams, academies } from "../db";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const officialRoutes = new Elysia({ prefix: "/api/officials" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    try {
      const list = await db.query.teamOfficials.findMany({
        orderBy: [desc(teamOfficials.createdAt)],
      });

      const allTeams = await db.query.teams.findMany();
      const allAcademies = await db.query.academies.findMany();

      const enriched = list.map((off) => {
        const team = allTeams.find((t) => t.id === off.teamId);
        const academy = allAcademies.find(
          (a) => a.id === off.academyId || a.id === team?.academyId
        );

        return {
          ...off,
          teamName: team?.name || "Tim Futsal",
          ageCategory: team?.ageCategory || "U16",
          academyName: academy?.name || "Akademi Futsal",
          teamLogoUrl:
            academy?.logoUrl ||
            "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
        };
      });

      return { success: true, data: enriched };
    } catch (err: any) {
      return { success: false, message: err.message, data: [] };
    }
  })
  .get("/:id", async ({ params, set }) => {
    try {
      const item = await db.query.teamOfficials.findFirst({
        where: eq(teamOfficials.id, params.id),
      });

      if (!item) {
        set.status = 404;
        return { success: false, message: "Official tidak ditemukan" };
      }

      const team = await db.query.teams.findFirst({
        where: eq(teams.id, item.teamId),
      });
      const academy = team
        ? await db.query.academies.findFirst({
            where: eq(academies.id, team.academyId),
          })
        : null;

      return {
        success: true,
        data: {
          ...item,
          teamName: team?.name || "Tim Futsal",
          academyName: academy?.name || "Akademi",
        },
      };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message };
    }
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const targetTeam = await db.query.teams.findFirst({
          where: eq(teams.id, body.teamId),
        });

        if (!targetTeam) {
          set.status = 400;
          return { success: false, message: "Tim tidak ditemukan" };
        }

        const created = await db
          .insert(teamOfficials)
          .values({
            teamId: body.teamId,
            academyId: targetTeam.academyId,
            fullName: body.fullName.trim(),
            role: body.role || "MANAJER",
            nik: body.nik?.trim() || null,
            phone: body.phone?.trim() || null,
            email: body.email?.trim() || null,
            license: body.license?.trim() || "Lisensi Level 1 Nasional",
            photoUrl:
              body.photoUrl?.trim() ||
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            documentDriveUrl: body.documentDriveUrl?.trim() || null,
            verificationStatus: body.verificationStatus || "APPROVED",
            verificationNotes: body.verificationNotes?.trim() || "Terdaftar Resmi Official Tim",
          })
          .returning();

        // If this official is a HEAD_COACH, sync with teams table
        if (body.role === "HEAD_COACH") {
          try {
            await db.update(teams).set({
              headCoach: body.fullName.trim(),
              coachLicense: body.license?.trim() || "Lisensi Level 1 Nasional",
            }).where(eq(teams.id, body.teamId));
          } catch (syncErr) {
            console.warn("Sync head coach to team failed:", syncErr);
          }
        }

        return {
          success: true,
          message: "Official tim berhasil didaftarkan",
          data: {
            ...created[0],
            teamName: targetTeam.name,
          },
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal mendaftarkan official" };
      }
    },
    {
      body: t.Object({
        teamId: t.String(),
        fullName: t.String(),
        role: t.String(),
        nik: t.Optional(t.String()),
        phone: t.Optional(t.String()),
        email: t.Optional(t.String()),
        license: t.Optional(t.String()),
        photoUrl: t.Optional(t.String()),
        documentDriveUrl: t.Optional(t.String()),
        verificationStatus: t.Optional(t.Union([t.Literal("PENDING"), t.Literal("APPROVED"), t.Literal("REJECTED")])),
        verificationNotes: t.Optional(t.String()),
      }),
    }
  )
  .post(
    "/bulk",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const { items } = body;
        if (!items || !Array.isArray(items) || items.length === 0) {
          set.status = 400;
          return { success: false, message: "Data official kosong" };
        }

        const allTeams = await db.query.teams.findMany();
        const insertedList = [];

        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (!item.fullName || !item.fullName.trim()) continue;

          // Match existing team
          const cleanName = (item.teamName || "").toLowerCase().trim();
          let matchedTeam = allTeams.find(
            (t) => t.name.toLowerCase().trim() === cleanName
          );

          if (!matchedTeam) {
            matchedTeam = allTeams.find(
              (t) =>
                cleanName.includes(t.name.toLowerCase().trim()) ||
                t.name.toLowerCase().trim().includes(cleanName)
            );
          }

          const targetTeam = matchedTeam || allTeams[0];
          const fallbackAvatars = [
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80"
          ];
          const photoUrlVal =
            item.photoUrl?.trim() ||
            item.linkFoto?.trim() ||
            fallbackAvatars[i % fallbackAvatars.length];

          const driveUrlVal =
            item.documentDriveUrl?.trim() ||
            item.linkGoogleDrive?.trim() ||
            item.googleDriveUrl?.trim() ||
            null;

          const created = await db
            .insert(teamOfficials)
            .values({
              teamId: targetTeam?.id || "team-1",
              academyId: targetTeam?.academyId || null,
              fullName: item.fullName.trim(),
              role: item.role?.trim() || "MANAJER",
              nik: item.nik?.trim() || item.nikKtp?.trim() || null,
              phone: item.phone?.trim() || item.noHp?.trim() || null,
              email: item.email?.trim() || null,
              license: item.license?.trim() || item.lisensi?.trim() || "Lisensi Level 1 Nasional",
              photoUrl: photoUrlVal,
              documentDriveUrl: driveUrlVal,
              verificationStatus: item.verificationStatus || "APPROVED",
              verificationNotes: "Diimpor via Tabel Excel/Spreadsheet Data Official",
            })
            .returning();

          insertedList.push({
            ...created[0],
            teamName: targetTeam?.name || item.teamName || "",
          });
        }

        return {
          success: true,
          message: `Berhasil mengimpor ${insertedList.length} data official tim`,
          data: insertedList,
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal mengimpor official tim" };
      }
    },
    {
      body: t.Object({
        items: t.Array(
          t.Object({
            teamName: t.Optional(t.String()),
            fullName: t.String(),
            role: t.Optional(t.String()),
            nik: t.Optional(t.String()),
            nikKtp: t.Optional(t.String()),
            phone: t.Optional(t.String()),
            noHp: t.Optional(t.String()),
            email: t.Optional(t.String()),
            license: t.Optional(t.String()),
            lisensi: t.Optional(t.String()),
            photoUrl: t.Optional(t.String()),
            linkFoto: t.Optional(t.String()),
            documentDriveUrl: t.Optional(t.String()),
            linkGoogleDrive: t.Optional(t.String()),
            googleDriveUrl: t.Optional(t.String()),
            verificationStatus: t.Optional(t.Union([t.Literal("PENDING"), t.Literal("APPROVED"), t.Literal("REJECTED")])),
          })
        ),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const updateData: Record<string, any> = {};
        if (body.fullName !== undefined) updateData.fullName = body.fullName.trim();
        if (body.role !== undefined) updateData.role = body.role.trim();
        if (body.teamId !== undefined) {
          updateData.teamId = body.teamId;
          const t = await db.query.teams.findFirst({ where: eq(teams.id, body.teamId) });
          if (t) updateData.academyId = t.academyId;
        }
        if (body.nik !== undefined) updateData.nik = body.nik?.trim() || null;
        if (body.phone !== undefined) updateData.phone = body.phone?.trim() || null;
        if (body.email !== undefined) updateData.email = body.email?.trim() || null;
        if (body.license !== undefined) updateData.license = body.license?.trim() || null;
        if (body.photoUrl !== undefined) updateData.photoUrl = body.photoUrl?.trim() || null;
        if (body.documentDriveUrl !== undefined) updateData.documentDriveUrl = body.documentDriveUrl?.trim() || null;
        if (body.verificationStatus !== undefined) updateData.verificationStatus = body.verificationStatus;
        if (body.verificationNotes !== undefined) updateData.verificationNotes = body.verificationNotes;

        const updated = await db
          .update(teamOfficials)
          .set(updateData)
          .where(eq(teamOfficials.id, params.id))
          .returning();

        if (!updated || updated.length === 0) {
          set.status = 404;
          return { success: false, message: "Official tidak ditemukan" };
        }

        // If this official is a HEAD_COACH, sync with teams table
        if (updated[0].role === "HEAD_COACH") {
          try {
            await db.update(teams).set({
              headCoach: updated[0].fullName,
              coachLicense: updated[0].license || "Lisensi Level 1 Nasional",
            }).where(eq(teams.id, updated[0].teamId));
          } catch (syncErr) {
            console.warn("Sync head coach to team on patch failed:", syncErr);
          }
        }

        const team = await db.query.teams.findFirst({ where: eq(teams.id, updated[0].teamId) });

        return {
          success: true,
          message: "Data official berhasil diperbarui",
          data: {
            ...updated[0],
            teamName: team?.name || "Tim Futsal",
          },
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal memperbarui official" };
      }
    },
    {
      body: t.Object({
        teamId: t.Optional(t.String()),
        fullName: t.Optional(t.String()),
        role: t.Optional(t.String()),
        nik: t.Optional(t.String()),
        phone: t.Optional(t.String()),
        email: t.Optional(t.String()),
        license: t.Optional(t.String()),
        photoUrl: t.Optional(t.String()),
        documentDriveUrl: t.Optional(t.String()),
        verificationStatus: t.Optional(t.Union([t.Literal("PENDING"), t.Literal("APPROVED"), t.Literal("REJECTED")])),
        verificationNotes: t.Optional(t.String()),
      }),
    }
  )
  .patch(
    "/:id/verify",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const rawStatus = (body.verificationStatus || body.status || "APPROVED").toUpperCase();
        const finalStatus = rawStatus === "VERIFIED" ? "APPROVED" : (rawStatus as "APPROVED" | "PENDING" | "REJECTED");
        const finalNotes = body.verificationNotes || body.notes || (finalStatus === "APPROVED" ? "Terverifikasi Resmi" : "Dokumen Belum Lengkap");

        const updated = await db
          .update(teamOfficials)
          .set({
            verificationStatus: finalStatus,
            verificationNotes: finalNotes,
          })
          .where(eq(teamOfficials.id, params.id))
          .returning();

        if (!updated.length) {
          set.status = 404;
          return { success: false, message: "Official tidak ditemukan" };
        }

        return { success: true, message: `Status verifikasi official: ${finalStatus}`, data: updated[0] };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message };
      }
    },
    {
      body: t.Object({
        verificationStatus: t.Optional(t.String()),
        status: t.Optional(t.String()),
        verificationNotes: t.Optional(t.String()),
        notes: t.Optional(t.String()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN"]);
    if ("error" in auth) return auth.error;

    try {
      const existing = await db.query.teamOfficials.findFirst({
        where: eq(teamOfficials.id, params.id),
      });

      if (!existing) {
        set.status = 404;
        return { success: false, message: "Official tidak ditemukan" };
      }

      await db.delete(teamOfficials).where(eq(teamOfficials.id, params.id));

      return {
        success: true,
        message: `Official ${existing.fullName} (${existing.role}) berhasil dihapus`,
      };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message || "Gagal menghapus official" };
    }
  });
