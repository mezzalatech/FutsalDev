import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, matches, matchEvents, standings, teams, players, competitions } from "../db";
import { eq, desc, and, inArray } from "drizzle-orm";
import { checkAgeEligibility } from "./players";
import { getJwtSecret, requireRole } from "../middleware/auth";

// Helper to recalculate standings for a competition
async function recalculateStandings(competitionId: string) {
  const allMatches = await db.query.matches.findMany({
    where: eq(matches.competitionId, competitionId),
  });

  const competitionTeams = await db.query.teams.findMany();
  
  // Map of team stats
  const statsMap = new Map<string, {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
    groupName: string;
  }>();

  for (const match of allMatches) {
    if (match.status === "FT" || match.status === "LIVE") {
      // Home
      if (!statsMap.has(match.homeTeamId)) {
        statsMap.set(match.homeTeamId, { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0, groupName: match.groupName || "Grup A" });
      }
      // Away
      if (!statsMap.has(match.awayTeamId)) {
        statsMap.set(match.awayTeamId, { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0, groupName: match.groupName || "Grup A" });
      }

      const home = statsMap.get(match.homeTeamId)!;
      const away = statsMap.get(match.awayTeamId)!;

      home.played += 1;
      away.played += 1;
      home.goalsFor += match.homeScore;
      home.goalsAgainst += match.awayScore;
      away.goalsFor += match.awayScore;
      away.goalsAgainst += match.homeScore;

      if (match.homeScore > match.awayScore) {
        home.won += 1;
        home.points += 3;
        away.lost += 1;
      } else if (match.homeScore < match.awayScore) {
        away.won += 1;
        away.points += 3;
        home.lost += 1;
      } else {
        home.drawn += 1;
        home.points += 1;
        away.drawn += 1;
        away.points += 1;
      }

      home.goalDifference = home.goalsFor - home.goalsAgainst;
      away.goalDifference = away.goalsFor - away.goalsAgainst;
    }
  }

  // Update standings table scoped by (competitionId, teamId)
  for (const [teamId, stats] of statsMap.entries()) {
    const existing = await db.query.standings.findFirst({
      where: and(eq(standings.competitionId, competitionId), eq(standings.teamId, teamId)),
    });

    if (existing) {
      await db.update(standings).set(stats).where(eq(standings.id, existing.id));
    } else {
      await db.insert(standings).values({
        competitionId,
        teamId,
        ...stats,
      });
    }
  }
}

export const matchRoutes = new Elysia({ prefix: "/api/matches" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    const list = await db.query.matches.findMany({
      orderBy: [desc(matches.matchDate)],
    });

    // Populate team names, academies, and competitions
    const allTeams = await db.query.teams.findMany();
    const allAcademies = await db.query.academies.findMany();
    const allEvents = await db.query.matchEvents.findMany();
    const allPlayers = await db.query.players.findMany();
    const allCompetitions = await db.query.competitions.findMany();

    const teamMap = new Map(allTeams.map(t => [t.id, t]));
    const acadMap = new Map(allAcademies.map(a => [a.id, a]));
    const playerMap = new Map(allPlayers.map(p => [p.id, p]));
    const compMap = new Map(allCompetitions.map(c => [c.id, c]));

    // 1. Check for and purge orphan matches whose competition was deleted
    const validCompIds = new Set(allCompetitions.map(c => c.id));
    const orphanMatches = (allCompetitions.length > 0)
      ? list.filter(m => m.competitionId && !validCompIds.has(m.competitionId))
      : [];

    if (orphanMatches.length > 0) {
      const orphanIds = orphanMatches.map(m => m.id);
      try {
        await db.delete(matchEvents).where(inArray(matchEvents.matchId, orphanIds));
        await db.delete(matches).where(inArray(matches.id, orphanIds));
      } catch (e) {
        console.warn("Auto-purge orphan matches:", e);
      }
    }

    const activeList = list.filter(m => !orphanMatches.some(om => om.id === m.id));

    // Populate team names, academies, and competitions safely
    const populated = activeList.map(m => {
      const homeT = teamMap.get(m.homeTeamId);
      const awayT = teamMap.get(m.awayTeamId);
      const homeA = homeT ? acadMap.get(homeT.academyId) : undefined;
      const awayA = awayT ? acadMap.get(awayT.academyId) : undefined;
      const comp = compMap.get(m.competitionId);

      const events = allEvents
        .filter(e => e.matchId === m.id)
        .map(e => ({
          ...e,
          playerName: playerMap.get(e.playerId)?.fullName || "Pemain Futsal",
        }));

      return {
        id: m.id,
        competitionTitle: comp?.title || "Liga AAFI Grand Champions 2026",
        ageCategory: homeT?.ageCategory || "U16",
        homeTeam: {
          id: m.homeTeamId,
          name: homeT?.name || m.homeTeamId,
          logoUrl: homeA?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
        },
        awayTeam: {
          id: m.awayTeamId,
          name: awayT?.name || m.awayTeamId,
          logoUrl: awayA?.logoUrl || "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80",
        },
        homeScore: m.homeScore,
        awayScore: m.awayScore,
        matchDate: m.matchDate,
        venue: m.venue,
        groupName: m.groupName || "Grup A",
        status: m.status,
        currentMinute: m.currentMinute,
        dspTeamA: (() => { try { return m.dspTeamA ? JSON.parse(m.dspTeamA) : null; } catch { return null; } })(),
        dspTeamB: (() => { try { return m.dspTeamB ? JSON.parse(m.dspTeamB) : null; } catch { return null; } })(),
        reportDetails: (() => { try { return m.reportDetails ? JSON.parse(m.reportDetails) : null; } catch { return null; } })(),
        events,
      };
    });

    return { success: true, data: populated };
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
      if ("error" in auth) return auth.error;

      const newId = body.id || `match-${Date.now()}`;
      const newMatch = {
        id: newId,
        competitionId: body.competitionId,
        homeTeamId: body.homeTeamId,
        awayTeamId: body.awayTeamId,
        matchDate: body.matchDate,
        venue: body.venue,
        groupName: body.groupName || "Grup A",
        matchWeek: body.matchWeek ? Number(body.matchWeek) : 1,
        homeScore: body.homeScore !== undefined ? Number(body.homeScore) : 0,
        awayScore: body.awayScore !== undefined ? Number(body.awayScore) : 0,
        status: body.status || "SCHEDULED",
        currentMinute: body.currentMinute !== undefined ? Number(body.currentMinute) : 0,
      };

      const created = await db.insert(matches).values(newMatch).returning();
      set.status = 201;
      return { success: true, data: created[0] };
    },
    {
      body: t.Object({
        id: t.Optional(t.String()),
        competitionId: t.String(),
        homeTeamId: t.String(),
        awayTeamId: t.String(),
        matchDate: t.String(),
        venue: t.String(),
        groupName: t.Optional(t.String()),
        matchWeek: t.Optional(t.Number()),
        homeScore: t.Optional(t.Number()),
        awayScore: t.Optional(t.Number()),
        status: t.Optional(t.Union([t.Literal("SCHEDULED"), t.Literal("LIVE"), t.Literal("FT"), t.Literal("POSTPONED")])),
        currentMinute: t.Optional(t.Number()),
      }),
    }
  )
  .put(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
      if ("error" in auth) return auth.error;

      const match = await db.query.matches.findFirst({
        where: eq(matches.id, params.id),
      });
      if (!match) {
        set.status = 404;
        return { success: false, message: "Pertandingan tidak ditemukan" };
      }

      const updateData: any = {};
      if (body.homeTeamId !== undefined) updateData.homeTeamId = body.homeTeamId;
      if (body.awayTeamId !== undefined) updateData.awayTeamId = body.awayTeamId;
      if (body.matchDate !== undefined) updateData.matchDate = body.matchDate;
      if (body.venue !== undefined) updateData.venue = body.venue;
      if (body.groupName !== undefined) updateData.groupName = body.groupName;
      if (body.matchWeek !== undefined) updateData.matchWeek = Number(body.matchWeek);
      if (body.homeScore !== undefined) updateData.homeScore = Number(body.homeScore);
      if (body.awayScore !== undefined) updateData.awayScore = Number(body.awayScore);
      if (body.status !== undefined) updateData.status = body.status;
      if (body.currentMinute !== undefined) updateData.currentMinute = Number(body.currentMinute);

      const updated = await db
        .update(matches)
        .set(updateData)
        .where(eq(matches.id, params.id))
        .returning();

      if (updated.length > 0 && (body.homeScore !== undefined || body.awayScore !== undefined || body.status !== undefined)) {
        await recalculateStandings(updated[0].competitionId).catch(() => {});
      }

      return { success: true, data: updated[0] };
    },
    {
      body: t.Object({
        homeTeamId: t.Optional(t.String()),
        awayTeamId: t.Optional(t.String()),
        matchDate: t.Optional(t.String()),
        venue: t.Optional(t.String()),
        groupName: t.Optional(t.String()),
        matchWeek: t.Optional(t.Number()),
        homeScore: t.Optional(t.Number()),
        awayScore: t.Optional(t.Number()),
        status: t.Optional(t.Union([t.Literal("SCHEDULED"), t.Literal("LIVE"), t.Literal("FT"), t.Literal("POSTPONED")])),
        currentMinute: t.Optional(t.Number()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
    if ("error" in auth) return auth.error;

    const match = await db.query.matches.findFirst({
      where: eq(matches.id, params.id),
    });
    if (!match) {
      return { success: true, message: "Pertandingan berhasil dihapus atau sudah tidak ada" };
    }

    await db.delete(matchEvents).where(eq(matchEvents.matchId, params.id));
    await db.delete(matches).where(eq(matches.id, params.id));
    await recalculateStandings(match.competitionId).catch(() => {});

    return { success: true, message: "Pertandingan berhasil dihapus", id: params.id };
  })
  .get("/:id", async ({ params, set }) => {
    const match = await db.query.matches.findFirst({
      where: eq(matches.id, params.id),
    });
    if (!match) {
      set.status = 404;
      return { success: false, message: "Pertandingan tidak ditemukan" };
    }
    const events = await db.query.matchEvents.findMany({
      where: eq(matchEvents.matchId, match.id),
    });
    return { success: true, data: { ...match, events } };
  })
  .patch(
    "/:id/score",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
      if ("error" in auth) return auth.error;

      const updated = await db
        .update(matches)
        .set({
          homeScore: body.homeScore,
          awayScore: body.awayScore,
          status: body.status,
          currentMinute: body.currentMinute || 0,
        })
        .where(eq(matches.id, params.id))
        .returning();

      if (updated.length > 0) {
        await recalculateStandings(updated[0].competitionId);
      }

      return { success: true, data: updated[0] };
    },
    {
      body: t.Object({
        homeScore: t.Number(),
        awayScore: t.Number(),
        status: t.Union([t.Literal("SCHEDULED"), t.Literal("LIVE"), t.Literal("FT"), t.Literal("POSTPONED")]),
        currentMinute: t.Optional(t.Number()),
      }),
    }
  )
  .post(
    "/:id/events",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
      if ("error" in auth) return auth.error;

      const match = await db.query.matches.findFirst({
        where: eq(matches.id, params.id),
      });

      if (!match) {
        set.status = 404;
        return { success: false, message: "Match not found" };
      }

      const event = await db
        .insert(matchEvents)
        .values({
          matchId: params.id,
          teamId: body.teamId,
          playerId: body.playerId,
          eventType: body.eventType,
          minute: body.minute,
        })
        .returning();

      // If goal or own goal, auto-increment score for the awarded team
      if (body.eventType === "GOAL" || body.eventType === "OWN_GOAL") {
        if (body.teamId === match.homeTeamId) {
          await db.update(matches).set({ homeScore: match.homeScore + 1 }).where(eq(matches.id, match.id));
        } else {
          await db.update(matches).set({ awayScore: match.awayScore + 1 }).where(eq(matches.id, match.id));
        }
        await recalculateStandings(match.competitionId);
      }

      broadcastMatchEvent({
        type: "MATCH_EVENT",
        matchId: params.id,
        event: event[0],
      });

      set.status = 201;
      return { success: true, data: event[0] };
    },
    {
      body: t.Object({
        teamId: t.String(),
        playerId: t.String(),
        eventType: t.Union([t.Literal("GOAL"), t.Literal("OWN_GOAL"), t.Literal("YELLOW_CARD"), t.Literal("RED_CARD")]),
        minute: t.Number(),
      }),
    }
  )
  .get("/:id/dsp", async ({ params, set }) => {
    const match = await db.query.matches.findFirst({
      where: eq(matches.id, params.id),
    });
    if (!match) {
      set.status = 404;
      return { success: false, message: "Pertandingan tidak ditemukan" };
    }

    let dspTeamA = null;
    let dspTeamB = null;
    let reportDetails = null;
    try { if (match.dspTeamA) dspTeamA = JSON.parse(match.dspTeamA); } catch {}
    try { if (match.dspTeamB) dspTeamB = JSON.parse(match.dspTeamB); } catch {}
    try { if (match.reportDetails) reportDetails = JSON.parse(match.reportDetails); } catch {}

    return {
      success: true,
      data: {
        matchId: match.id,
        teamA: dspTeamA,
        teamB: dspTeamB,
        reportDetails,
      },
    };
  })
  .post(
    "/:id/dsp",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      const match = await db.query.matches.findFirst({
        where: eq(matches.id, params.id),
      });
      if (!match) {
        set.status = 404;
        return { success: false, message: "Pertandingan tidak ditemukan" };
      }

      const { teamSide, dsp, reportDetails } = body as any;

      // Validate player age eligibility if dsp.players is submitted
      if (dsp?.players && Array.isArray(dsp.players) && dsp.players.length > 0) {
        const comp = match.competitionId ? await db.query.competitions.findFirst({ where: eq(competitions.id, match.competitionId) }) : null;
        const homeTeam = await db.query.teams.findFirst({ where: eq(teams.id, match.homeTeamId) });
        const matchCategory = comp?.ageCategory || homeTeam?.ageCategory || "U16";

        for (const p of dsp.players) {
          if (p.playerId) {
            const dbPlayer = await db.query.players.findFirst({ where: eq(players.id, p.playerId) });
            if (dbPlayer?.birthDate) {
              const check = checkAgeEligibility(dbPlayer.birthDate, matchCategory);
              if (!check.eligible) {
                set.status = 400;
                return {
                  success: false,
                  message: `Gagal Validasi Kategori Usia: Atlet ${p.fullName || dbPlayer.fullName} (${dbPlayer.birthDate}) tidak memenuhi syarat untuk divisi ${matchCategory}. ${check.message}`,
                };
              }
            }
          }
        }
      }

      const updateData: any = {};
      if (teamSide === "teamA" && dsp) {
        updateData.dspTeamA = JSON.stringify(dsp);
      } else if (teamSide === "teamB" && dsp) {
        updateData.dspTeamB = JSON.stringify(dsp);
      }

      if (reportDetails) {
        updateData.reportDetails = JSON.stringify(reportDetails);
      }

      if (Object.keys(updateData).length > 0) {
        await db.update(matches).set(updateData).where(eq(matches.id, params.id));
      }

      // Broadcast update to real-time subscribers (officials / meja wasit)
      broadcastMatchEvent({
        type: "DSP_UPDATED",
        matchId: params.id,
        teamSide,
        dsp,
        timestamp: new Date().toISOString(),
      });

      return {
        success: true,
        message: `DSP ${teamSide === "teamA" ? "Tim Tuan Rumah" : "Tim Tamu"} berhasil disimpan`,
        data: {
          matchId: params.id,
          teamSide,
          dsp,
        },
      };
    },
    {
      body: t.Object({
        teamSide: t.Union([t.Literal("teamA"), t.Literal("teamB")]),
        dsp: t.Any(),
        reportDetails: t.Optional(t.Any()),
      }),
    }
  )
  .get("/live-stream", ({ set }) => {
    set.headers["Content-Type"] = "text/event-stream";
    set.headers["Cache-Control"] = "no-cache, no-transform";
    set.headers["Connection"] = "keep-alive";
    set.headers["Access-Control-Allow-Origin"] = "*";

    let pingInterval: any = null;
    let client: ((data: any) => void) | null = null;

    const stream = new ReadableStream({
      start(controller) {
        client = (data: any) => {
          try {
            controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(data)}\n\n`));
          } catch {
            if (client) sseClients.delete(client);
          }
        };
        sseClients.add(client);
        client({ type: "CONNECTED", message: "Live match stream connected" });

        // Heartbeat ping every 15s
        pingInterval = setInterval(() => {
          try {
            controller.enqueue(new TextEncoder().encode(`: ping\n\n`));
          } catch {
            if (pingInterval) clearInterval(pingInterval);
            if (client) sseClients.delete(client);
          }
        }, 15000);
      },
      cancel() {
        if (pingInterval) clearInterval(pingInterval);
        if (client) sseClients.delete(client);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "Access-Control-Allow-Origin": "*",
      },
    });
  });

const sseClients = new Set<(data: any) => void>();

export function broadcastMatchEvent(payload: any) {
  for (const client of sseClients) {
    try {
      client(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

