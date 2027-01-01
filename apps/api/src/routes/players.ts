import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, players, teams } from "../db";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

const SCHOOL_RANK: Record<string, number> = { SD: 1, SMP: 2, SMA: 3, KULIAH: 4, UMUM: 5 };

export function isValidAssetUrl(value: string | undefined | null, allowWebpData = false): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("/uploads/")) {
    return true;
  }
  if (allowWebpData && trimmed.startsWith("data:image/webp;base64,")) {
    // Cap compressed WebP data URL at ~100 KB raw string length to protect storage
    return trimmed.length <= 140_000;
  }
  return false;
}

export function checkAgeEligibility(birthDateStr: string, ageCategory: string, seasonYear = 2026) {
  if (!birthDateStr) {
    return { eligible: false, age: 0, maxAge: 0, message: "Tanggal lahir pemain tidak tersedia" };
  }

  const birthDate = new Date(birthDateStr);
  const birthYear = birthDate.getFullYear();
  if (isNaN(birthYear)) {
    return { eligible: false, age: 0, maxAge: 0, message: "Format tanggal lahir tidak valid" };
  }

  const age = seasonYear - birthYear;
  let maxAge = 16;
  const upper = (ageCategory || "").toUpperCase().trim();
  if (upper === "SENIOR" || upper === "OPEN" || upper === "UMUM" || upper === "VETERAN") {
    maxAge = 99;
  } else {
    const match = upper.match(/\d+/);
    if (match) {
      maxAge = parseInt(match[0], 10);
    }
  }

  if (age > maxAge) {
    return {
      eligible: false,
      age,
      maxAge,
      message: `Pemain berusia ${age} tahun (kelahiran ${birthYear}). Tidak memenuhi syarat untuk kategori ${ageCategory} (batas maksimal ${maxAge} tahun / minimal kelahiran ${seasonYear - maxAge}).`,
    };
  }

  return { eligible: true, age, maxAge };
}

export const playerRoutes = new Elysia({ prefix: "/api/players" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    try {
      const list = await db.query.players.findMany({
        orderBy: [desc(players.createdAt)],
      });
      const allTeams = await db.query.teams.findMany();
      const allAcademies = await db.query.academies.findMany();

      const enriched = list.map(p => {
        const team = allTeams.find(t => t.id === p.teamId);
        const academy = team ? allAcademies.find(a => a.id === team.academyId) : undefined;
        return {
          ...p,
          teamName: team?.name || (academy ? `${academy.name} U-16` : "Tim Futsal"),
          academyName: academy?.name || "Akademi Futsal",
        };
      });

      return { success: true, data: enriched };
    } catch (err: any) {
      return { success: false, message: err.message || "Gagal memuat pemain", data: [] };
    }
  })
  .get("/me", async ({ headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["PLAYER"]);
    if ("error" in auth) return auth.error;
    if (!auth.user.playerId) {
      set.status = 404;
      return { success: false, message: "Profil pemain belum terhubung dengan akun ini" };
    }

    const player = await db.query.players.findFirst({
      where: eq(players.id, auth.user.playerId),
    });
    if (!player) {
      set.status = 404;
      return { success: false, message: "Data pemain tidak ditemukan" };
    }

    const team = await db.query.teams.findFirst({ where: eq(teams.id, player.teamId) });
    const allAcads = await db.query.academies.findMany();
    const acad = team ? allAcads.find((a) => a.id === team.academyId) : undefined;
    const currentSchool = player.currentSchoolId
      ? allAcads.find((a) => a.id === player.currentSchoolId)
      : undefined;

    return {
      success: true,
      data: {
        ...player,
        teamName: team?.name || "Tim Futsal",
        ageCategory: team?.ageCategory || "U16",
        academyName: acad?.name || "Akademi Futsal",
        currentSchoolName: currentSchool?.name || null,
      },
    };
  })
  .patch(
    "/me",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["PLAYER"]);
      if ("error" in auth) return auth.error;
      if (!auth.user.playerId) {
        set.status = 404;
        return { success: false, message: "Profil pemain belum terhubung dengan akun ini" };
      }

      const existing = await db.query.players.findFirst({
        where: eq(players.id, auth.user.playerId),
      });
      if (!existing) {
        set.status = 404;
        return { success: false, message: "Data pemain tidak ditemukan" };
      }

      const nextTeamId = body.teamId ?? existing.teamId;
      const team = await db.query.teams.findFirst({ where: eq(teams.id, nextTeamId) });
      if (!team) {
        set.status = 400;
        return { success: false, message: "Tim yang dipilih tidak ditemukan" };
      }

      const nextBirthDate = body.birthDate ?? existing.birthDate;
      const ageCheck = checkAgeEligibility(nextBirthDate, team.ageCategory || "U16");
      if (!ageCheck.eligible) {
        set.status = 400;
        return { success: false, error: "AGE_INELIGIBLE", message: ageCheck.message };
      }

      const urlChecks = [
        { label: "Foto", value: body.photoUrl, allowWebpData: true },
        { label: "Dokumen Google Drive", value: body.documentDriveUrl, allowWebpData: false },
        { label: "Akte Kelahiran", value: body.documentAkteUrl, allowWebpData: false },
        { label: "Kartu Keluarga", value: body.documentKkUrl, allowWebpData: false },
        { label: "Bukti NISN", value: body.documentNisnUrl, allowWebpData: false },
      ];
      for (const f of urlChecks) {
        if (f.value !== undefined && !isValidAssetUrl(f.value, f.allowWebpData)) {
          set.status = 400;
          return { success: false, message: `${f.label} tidak valid. Gunakan tautan https:// atau WebP ≤ 100 KB.` };
        }
      }

      // Block players from downgrading their own school level (e.g. SMA -> SMP)
      if (
        body.schoolLevel !== undefined &&
        existing.schoolLevel &&
        SCHOOL_RANK[body.schoolLevel] < SCHOOL_RANK[existing.schoolLevel]
      ) {
        set.status = 400;
        return {
          success: false,
          error: "SCHOOL_LEVEL_DOWNGRADE",
          message: `Jenjang sekolah tidak dapat diturunkan dari ${existing.schoolLevel} ke ${body.schoolLevel}. Hubungi Superadmin jika ada kesalahan data.`,
        };
      }

      const updateData: Record<string, any> = {};
      if (body.fullName !== undefined) updateData.fullName = body.fullName.trim();
      if (body.nickname !== undefined) updateData.nickname = body.nickname?.trim() || null;
      if (body.nisn !== undefined) updateData.nisn = body.nisn?.trim() || null;
      if (body.birthPlace !== undefined) updateData.birthPlace = body.birthPlace.trim();
      if (body.birthDate !== undefined) updateData.birthDate = body.birthDate.trim();
      if (body.jerseyNumber !== undefined) updateData.jerseyNumber = Number(body.jerseyNumber);
      if (body.position !== undefined) updateData.position = body.position;
      if (body.teamId !== undefined) updateData.teamId = body.teamId;
      if (body.schoolLevel !== undefined) updateData.schoolLevel = body.schoolLevel;
      if (body.currentSchoolId !== undefined) updateData.currentSchoolId = body.currentSchoolId || null;
      if (body.photoUrl !== undefined) updateData.photoUrl = body.photoUrl?.trim() || null;
      if (body.documentDriveUrl !== undefined) updateData.documentDriveUrl = body.documentDriveUrl?.trim() || null;
      if (body.documentAkteUrl !== undefined) updateData.documentAkteUrl = body.documentAkteUrl?.trim() || null;
      if (body.documentKkUrl !== undefined) updateData.documentKkUrl = body.documentKkUrl?.trim() || null;
      if (body.documentNisnUrl !== undefined) updateData.documentNisnUrl = body.documentNisnUrl?.trim() || null;

      // Identity/document/school edits after approval require admin re-verification
      const identityChanged =
        (body.fullName !== undefined && body.fullName.trim() !== existing.fullName) ||
        (body.birthDate !== undefined && body.birthDate.trim() !== existing.birthDate) ||
        (body.birthPlace !== undefined && body.birthPlace.trim() !== existing.birthPlace) ||
        (body.nisn !== undefined && (body.nisn?.trim() || null) !== (existing.nisn || null)) ||
        (body.teamId !== undefined && body.teamId !== existing.teamId) ||
        (body.schoolLevel !== undefined && body.schoolLevel !== existing.schoolLevel) ||
        (body.currentSchoolId !== undefined && (body.currentSchoolId || null) !== (existing.currentSchoolId || null)) ||
        (body.documentDriveUrl !== undefined && (body.documentDriveUrl?.trim() || null) !== (existing.documentDriveUrl || null)) ||
        (body.documentAkteUrl !== undefined && (body.documentAkteUrl?.trim() || null) !== (existing.documentAkteUrl || null)) ||
        (body.documentKkUrl !== undefined && (body.documentKkUrl?.trim() || null) !== (existing.documentKkUrl || null)) ||
        (body.documentNisnUrl !== undefined && (body.documentNisnUrl?.trim() || null) !== (existing.documentNisnUrl || null));

      if (identityChanged && existing.verificationStatus === "APPROVED") {
        updateData.verificationStatus = "PENDING";
        updateData.verificationNotes = "Data identitas/dokumen diperbarui oleh pemain — menunggu verifikasi ulang.";
      } else if (identityChanged && existing.verificationStatus === "REJECTED") {
        updateData.verificationStatus = "PENDING";
        updateData.verificationNotes = "Perbaikan dikirim oleh pemain — menunggu verifikasi ulang.";
      }

      const updated = await db
        .update(players)
        .set(updateData)
        .where(eq(players.id, existing.id))
        .returning();

      return {
        success: true,
        message: identityChanged && existing.verificationStatus !== "PENDING"
          ? "Profil diperbarui. Status kembali PENDING untuk verifikasi ulang."
          : "Profil pemain berhasil diperbarui.",
        data: {
          ...updated[0],
          teamName: team.name,
          ageCategory: team.ageCategory,
        },
      };
    },
    {
      body: t.Object({
        teamId: t.Optional(t.String()),
        fullName: t.Optional(t.String()),
        nickname: t.Optional(t.String()),
        nisn: t.Optional(t.String()),
        birthPlace: t.Optional(t.String()),
        birthDate: t.Optional(t.String()),
        jerseyNumber: t.Optional(t.Number()),
        position: t.Optional(t.Union([t.Literal("GK"), t.Literal("ANCHOR"), t.Literal("FLANK"), t.Literal("PIVOT")])),
        schoolLevel: t.Optional(t.Union([t.Literal("SD"), t.Literal("SMP"), t.Literal("SMA"), t.Literal("KULIAH"), t.Literal("UMUM")])),
        currentSchoolId: t.Optional(t.Union([t.String(), t.Null()])),
        photoUrl: t.Optional(t.String()),
        documentDriveUrl: t.Optional(t.String()),
        documentAkteUrl: t.Optional(t.String()),
        documentKkUrl: t.Optional(t.String()),
        documentNisnUrl: t.Optional(t.String()),
      }),
    }
  )
  .get("/:id", async ({ params, set }) => {
    try {
      const player = await db.query.players.findFirst({
        where: eq(players.id, params.id),
      });
      if (!player) {
        set.status = 404;
        return { success: false, message: "Pemain tidak ditemukan" };
      }
      return { success: true, data: player };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message };
    }
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        let teamCategory = "U16";
        let targetTeamId = body.teamId;

        // 1. Check if the teamId exists in SQLite
        const existingTeam = await db.query.teams.findFirst({
          where: eq(teams.id, body.teamId),
        });

        if (existingTeam) {
          teamCategory = existingTeam.ageCategory || "U16";
        } else {
          // Fallback: Check if there's any team or create a team under the first academy
          const firstTeam = await db.query.teams.findFirst();
          if (firstTeam) {
            targetTeamId = firstTeam.id;
            teamCategory = firstTeam.ageCategory || "U16";
          } else {
            const firstAcademy = await db.query.academies.findFirst();
            if (firstAcademy) {
              const newTeam = await db.insert(teams).values({
                academyId: firstAcademy.id,
                name: `${firstAcademy.name} U-16`,
                ageCategory: "U16",
                headCoach: firstAcademy.ownerName,
              }).returning();
              targetTeamId = newTeam[0].id;
              teamCategory = "U16";
            }
          }
        }

        // 2. Strict Age Verification
        const validation = checkAgeEligibility(body.birthDate, teamCategory);
        if (!validation.eligible) {
          set.status = 400;
          return {
            success: false,
            error: "AGE_INELIGIBLE",
            message: validation.message,
            details: {
              calculatedAge: validation.age,
              categoryLimit: validation.maxAge,
              category: teamCategory,
            },
          };
        }

        const canSetVerification = auth.user.role === "SUPERADMIN" || auth.user.role === "ORGANIZER_ADMIN";
        const created = await db.insert(players).values({
          teamId: targetTeamId,
          fullName: body.fullName,
          nickname: body.nickname || null,
          nisn: body.nisn || null,
          birthPlace: body.birthPlace,
          birthDate: body.birthDate,
          jerseyNumber: body.jerseyNumber,
          position: body.position,
          photoUrl: body.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
          documentDriveUrl: body.documentDriveUrl || null,
          documentAkteUrl: body.documentAkteUrl || null,
          documentKkUrl: body.documentKkUrl || null,
          documentNisnUrl: body.documentNisnUrl || null,
          verificationStatus: canSetVerification ? (body.verificationStatus || "APPROVED") : "PENDING",
          verificationNotes: canSetVerification
            ? (body.verificationNotes || "Didaftarkan oleh Administrator")
            : "Didaftarkan oleh Manajer Akademi — menunggu verifikasi admin/panpel.",
        }).returning();

        set.status = 201;
        return { success: true, message: "Pemain berhasil didaftarkan", data: created[0] };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal menyimpan pemain" };
      }
    },
    {
      body: t.Object({
        teamId: t.String(),
        fullName: t.String(),
        nickname: t.Optional(t.String()),
        nisn: t.Optional(t.String()),
        birthPlace: t.String(),
        birthDate: t.String(),
        jerseyNumber: t.Number(),
        position: t.Union([t.Literal("GK"), t.Literal("ANCHOR"), t.Literal("FLANK"), t.Literal("PIVOT")]),
        photoUrl: t.Optional(t.String()),
        documentDriveUrl: t.Optional(t.String()),
        documentAkteUrl: t.Optional(t.String()),
        documentKkUrl: t.Optional(t.String()),
        documentNisnUrl: t.Optional(t.String()),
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
          return { success: false, message: "Data pemain kosong" };
        }

        const allTeams = await db.query.teams.findMany();
        const allAcademies = await db.query.academies.findMany();
        const allExistingPlayers = await db.query.players.findMany();

        const processedList = [];
        let updatedCount = 0;
        let insertedCount = 0;

        const positions: Array<"GK" | "ANCHOR" | "FLANK" | "PIVOT"> = ["GK", "ANCHOR", "FLANK", "PIVOT"];

        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (!item.fullName || !item.fullName.trim()) continue;

          const cleanFullName = item.fullName.trim();
          const cleanFullNameLower = cleanFullName.toLowerCase();
          const nisnVal = (item.nisnNik || item.nisn || "").trim();
          const birthPlace = (item.birthPlace || "Paser").trim();
          const birthDate = (item.birthDate || "2010-01-01").trim();

          // Match existing team or academy
          const cleanName = (item.teamName || "").toLowerCase().trim();
          let matchedTeam = allTeams.find(t => 
            t.name.toLowerCase().trim() === cleanName
          );

          if (!matchedTeam) {
            matchedTeam = allTeams.find(t => 
              cleanName.includes(t.name.toLowerCase().trim()) ||
              t.name.toLowerCase().trim().includes(cleanName)
            );
          }

          if (!matchedTeam) {
            // Find by matching academy name
            const matchedAcademy = allAcademies.find(a => 
              cleanName.includes(a.name.toLowerCase().trim()) ||
              a.name.toLowerCase().trim().includes(cleanName)
            );
            if (matchedAcademy) {
              matchedTeam = allTeams.find(t => t.academyId === matchedAcademy.id);
              if (!matchedTeam) {
                const created = await db.insert(teams).values({
                  academyId: matchedAcademy.id,
                  name: `${matchedAcademy.name} U-16`,
                  ageCategory: "U16",
                  headCoach: matchedAcademy.ownerName || "Head Coach",
                }).returning();
                matchedTeam = created[0];
                allTeams.push(matchedTeam);
              }
            }
          }

          const targetTeamId = matchedTeam ? matchedTeam.id : (allTeams[0]?.id || "team-1");
          const targetTeamName = matchedTeam ? matchedTeam.name : (allTeams[0]?.name || item.teamName || "Tim Futsal");

          const assignedPosition = (item.position && positions.includes(item.position as any))
            ? (item.position as "GK" | "ANCHOR" | "FLANK" | "PIVOT")
            : positions[i % positions.length];

          const assignedJersey = item.jerseyNumber && item.jerseyNumber > 0 ? Number(item.jerseyNumber) : ((i % 30) + 1);
          const fallbackAvatars = [
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80"
          ];
          const photoUrlVal = item.photoUrl?.trim() || (item as any).linkFoto?.trim() || (item as any).fotoUrl?.trim() || fallbackAvatars[i % fallbackAvatars.length];
          const driveUrlVal = item.documentDriveUrl || item.googleDriveUrl || item.linkGoogleDrive || null;

          // SMART UPSERT: Check if this player already exists in database
          const existingPlayer = allExistingPlayers.find(p => {
            const matchNisn = nisnVal && p.nisn && p.nisn.trim() === nisnVal && nisnVal.length > 3;
            if (matchNisn) return true;

            const matchName = p.fullName.trim().toLowerCase() === cleanFullNameLower;
            const matchTeam = p.teamId === targetTeamId;
            const matchBirth = birthDate && p.birthDate === birthDate;

            return matchName && (matchTeam || matchBirth);
          });

          if (existingPlayer) {
            // REVISI / UPDATE EXISTING DATA
            const updated = await db.update(players).set({
              fullName: cleanFullName,
              nickname: item.nickname?.trim() || cleanFullName.split(" ")[0],
              nisn: nisnVal || existingPlayer.nisn || null,
              birthPlace: birthPlace || existingPlayer.birthPlace,
              birthDate: birthDate || existingPlayer.birthDate,
              teamId: targetTeamId,
              photoUrl: photoUrlVal || existingPlayer.photoUrl,
              documentDriveUrl: driveUrlVal || existingPlayer.documentDriveUrl,
              verificationStatus: item.verificationStatus || existingPlayer.verificationStatus || "APPROVED",
              verificationNotes: "Direvisi via Import Spreadsheet Excel Atlet",
            }).where(eq(players.id, existingPlayer.id)).returning();

            processedList.push({
              ...updated[0],
              teamName: targetTeamName,
              isUpdated: true,
            });
            updatedCount++;
          } else {
            // INSERT AS NEW RECORD
            const created = await db.insert(players).values({
              teamId: targetTeamId,
              fullName: cleanFullName,
              nickname: item.nickname?.trim() || cleanFullName.split(" ")[0],
              nisn: nisnVal || null,
              birthPlace,
              birthDate,
              jerseyNumber: assignedJersey,
              position: assignedPosition,
              photoUrl: photoUrlVal,
              documentDriveUrl: driveUrlVal,
              verificationStatus: item.verificationStatus || "APPROVED",
              verificationNotes: "Diimpor via Tabel Excel/Spreadsheet Data Atlet",
            }).returning();

            processedList.push({
              ...created[0],
              teamName: targetTeamName,
              isInserted: true,
            });
            insertedCount++;
          }
        }

        // Fetch all fresh players to return complete state
        const allLatestPlayers = await db.query.players.findMany();
        const enrichedAll = allLatestPlayers.map(p => {
          const team = allTeams.find(t => t.id === p.teamId);
          const academy = team ? allAcademies.find(a => a.id === team.academyId) : undefined;
          return {
            ...p,
            teamName: team?.name || (academy ? `${academy.name} U-16` : "Tim Futsal"),
            academyName: academy?.name || "Akademi Futsal",
          };
        });

        return {
          success: true,
          message: `Berhasil memproses ${processedList.length} data: ${updatedCount} direvisi/diperbarui, ${insertedCount} data baru ditambahkan.`,
          updatedCount,
          insertedCount,
          data: enrichedAll,
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal mengimpor pemain" };
      }
    },
    {
      body: t.Object({
        items: t.Array(
          t.Object({
            teamName: t.Optional(t.String()),
            fullName: t.String(),
            nisnNik: t.Optional(t.String()),
            nisn: t.Optional(t.String()),
            birthPlace: t.Optional(t.String()),
            birthDate: t.Optional(t.String()),
            jerseyNumber: t.Optional(t.Number()),
            position: t.Optional(t.String()),
            photoUrl: t.Optional(t.String()),
            linkFoto: t.Optional(t.String()),
            fotoUrl: t.Optional(t.String()),
            documentDriveUrl: t.Optional(t.String()),
            googleDriveUrl: t.Optional(t.String()),
            linkGoogleDrive: t.Optional(t.String()),
            verificationStatus: t.Optional(t.Union([t.Literal("PENDING"), t.Literal("APPROVED"), t.Literal("REJECTED")])),
            nickname: t.Optional(t.String()),
          })
        ),
      }),
    }
  )
  .post("/deduplicate", async ({ headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    try {
      const allPlayers = await db.query.players.findMany();
      const seenMap = new Map<string, typeof allPlayers[0]>();
      const idsToDelete: string[] = [];

      for (const p of allPlayers) {
        const key = (p.nisn && p.nisn.trim().length > 3)
          ? `nisn_${p.nisn.trim()}`
          : `name_${p.fullName.trim().toLowerCase()}_${p.teamId}`;

        if (seenMap.has(key)) {
          // Duplicate found! Keep the one with better data or latest, mark this one for deletion
          idsToDelete.push(p.id);
        } else {
          seenMap.set(key, p);
        }
      }

      if (idsToDelete.length > 0) {
        for (const id of idsToDelete) {
          await db.delete(players).where(eq(players.id, id));
        }
      }

      const cleanList = await db.query.players.findMany();
      return {
        success: true,
        message: `Berhasil membersihkan ${idsToDelete.length} data duplikat. Total pemain unik: ${cleanList.length}.`,
        deletedCount: idsToDelete.length,
        totalRemaining: cleanList.length,
      };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message || "Gagal melakukan deduplikasi" };
    }
  })
  .patch(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const updateData: Record<string, any> = {};
        if (body.fullName !== undefined) updateData.fullName = body.fullName;
        if (body.nickname !== undefined) updateData.nickname = body.nickname;
        if (body.nisn !== undefined) updateData.nisn = body.nisn;
        if (body.birthPlace !== undefined) updateData.birthPlace = body.birthPlace;
        if (body.birthDate !== undefined) updateData.birthDate = body.birthDate;
        if (body.jerseyNumber !== undefined) updateData.jerseyNumber = body.jerseyNumber;
        if (body.position !== undefined) updateData.position = body.position;
        if (body.teamId !== undefined) updateData.teamId = body.teamId;
        if (body.photoUrl !== undefined) updateData.photoUrl = body.photoUrl;
        if (body.documentDriveUrl !== undefined) updateData.documentDriveUrl = body.documentDriveUrl;
        if (body.documentAkteUrl !== undefined) updateData.documentAkteUrl = body.documentAkteUrl;
        if (body.documentKkUrl !== undefined) updateData.documentKkUrl = body.documentKkUrl;
        if (body.documentNisnUrl !== undefined) updateData.documentNisnUrl = body.documentNisnUrl;
        const canSetVerification = auth.user.role === "SUPERADMIN" || auth.user.role === "ORGANIZER_ADMIN";
        if (canSetVerification && body.verificationStatus !== undefined) updateData.verificationStatus = body.verificationStatus;
        if (canSetVerification && body.verificationNotes !== undefined) updateData.verificationNotes = body.verificationNotes;

        const updated = await db
          .update(players)
          .set(updateData)
          .where(eq(players.id, params.id))
          .returning();

        if (!updated || updated.length === 0) {
          set.status = 404;
          return { success: false, message: "Pemain tidak ditemukan" };
        }

        const allTeams = await db.query.teams.findMany();
        const team = allTeams.find(t => t.id === updated[0].teamId);

        return {
          success: true,
          message: "Data pemain berhasil diperbarui",
          data: {
            ...updated[0],
            teamName: team?.name || "Tim Futsal",
          },
        };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message || "Gagal memperbarui data pemain" };
      }
    },
    {
      body: t.Object({
        teamId: t.Optional(t.String()),
        fullName: t.Optional(t.String()),
        nickname: t.Optional(t.String()),
        nisn: t.Optional(t.String()),
        birthPlace: t.Optional(t.String()),
        birthDate: t.Optional(t.String()),
        jerseyNumber: t.Optional(t.Number()),
        position: t.Optional(t.Union([t.Literal("GK"), t.Literal("ANCHOR"), t.Literal("FLANK"), t.Literal("PIVOT")])),
        schoolLevel: t.Optional(t.Union([t.Literal("SD"), t.Literal("SMP"), t.Literal("SMA"), t.Literal("KULIAH"), t.Literal("UMUM")])),
        currentSchoolId: t.Optional(t.Union([t.String(), t.Null()])),
        photoUrl: t.Optional(t.String()),
        documentDriveUrl: t.Optional(t.String()),
        documentAkteUrl: t.Optional(t.String()),
        documentKkUrl: t.Optional(t.String()),
        documentNisnUrl: t.Optional(t.String()),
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
        const updated = await db
          .update(players)
          .set({
            verificationStatus: body.verificationStatus,
            verificationNotes: body.verificationNotes || null,
          })
          .where(eq(players.id, params.id))
          .returning();
        return { success: true, data: updated[0] };
      } catch (err: any) {
        return { success: false, message: err.message };
      }
    },
    {
      body: t.Object({
        verificationStatus: t.Union([t.Literal("PENDING"), t.Literal("APPROVED"), t.Literal("REJECTED")]),
        verificationNotes: t.Optional(t.String()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    try {
      await db.delete(players).where(eq(players.id, params.id));
      return { success: true, message: "Pemain berhasil dihapus" };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message };
    }
  });
