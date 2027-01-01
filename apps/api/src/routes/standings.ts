import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db, standings, teams, academies, competitions, matches, matchEvents, players } from "../db";
import { eq, and, asc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

interface TeamComputedStats {
  position: number;
  teamId: string;
  teamName: string;
  academyName: string;
  academyLogo: string;
  city: string;
  competitionId: string;
  competitionTitle: string;
  ageCategory: string;
  groupName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  regularWon: number;
  penaltyWon: number;
  penaltyLost: number;
  regularLost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  cleanSheets: number;
  home: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
  };
  away: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
  };
  form: string[];
  recentMatches: Array<{
    matchId: string;
    opponentName: string;
    opponentLogo: string;
    isHome: boolean;
    teamScore: number;
    opponentScore: number;
    result: "W" | "D" | "L";
    date: string;
  }>;
  yellowCards: number;
  redCards: number;
  fairplayScore: number;
}

export async function computeStandingsData(targetCompetitionId?: string, targetAgeCategory?: string) {
  // Load base data
  const allCompetitions = await db.query.competitions.findMany();
  const allTeams = await db.query.teams.findMany();
  const allAcademies = await db.query.academies.findMany();
  const allMatches = await db.query.matches.findMany({
    orderBy: [asc(matches.matchDate), asc(matches.createdAt)],
  });
  const allEvents = await db.query.matchEvents.findMany();
  const allPlayers = await db.query.players.findMany();

  const teamMap = new Map(allTeams.map((t) => [t.id, t]));
  const acadMap = new Map(allAcademies.map((a) => [a.id, a]));
  const playerMap = new Map(allPlayers.map((p) => [p.id, p]));

  // Filter competitions if requested
  let activeComps = allCompetitions;
  if (targetCompetitionId && targetCompetitionId !== "ALL") {
    activeComps = activeComps.filter((c) => c.id === targetCompetitionId);
  }
  if (targetAgeCategory && targetAgeCategory !== "ALL") {
    activeComps = activeComps.filter((c) => c.ageCategory.toUpperCase() === targetAgeCategory.toUpperCase());
  }

  // If no specific competition matched filter, fallback to all
  if (activeComps.length === 0) {
    activeComps = allCompetitions;
  }

  const resultsByComp = new Map<string, TeamComputedStats[]>();
  const allScorerGoalMap = new Map<string, { playerId: string; goals: number; teamId: string }>();

  // Process each competition
  for (const comp of activeComps) {
    let enrolledTeamIds: string[] = [];
    try {
      enrolledTeamIds = JSON.parse(comp.enrolledTeamIds || "[]");
    } catch {
      enrolledTeamIds = [];
    }

    // Also include any teams that actually played matches in this competition
    const compMatches = allMatches.filter((m) => m.competitionId === comp.id);
    for (const m of compMatches) {
      if (m.homeTeamId && !enrolledTeamIds.includes(m.homeTeamId)) enrolledTeamIds.push(m.homeTeamId);
      if (m.awayTeamId && !enrolledTeamIds.includes(m.awayTeamId)) enrolledTeamIds.push(m.awayTeamId);
    }

    // Filter valid enrolled teams that exist in teams table
    const validTeamIds = enrolledTeamIds.filter((tid) => teamMap.has(tid));

    const statsMap = new Map<string, TeamComputedStats>();

    for (const tid of validTeamIds) {
      const team = teamMap.get(tid)!;
      const acad = team.academyId ? acadMap.get(team.academyId) : null;
      statsMap.set(tid, {
        position: 0,
        teamId: tid,
        teamName: team.name || "Tim Futsal",
        academyName: acad?.name || team.name || "Akademi Futsal",
        academyLogo: acad?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
        city: acad?.city || "Paser",
        competitionId: comp.id,
        competitionTitle: comp.title,
        ageCategory: comp.ageCategory,
        groupName: "Grup A",
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        regularWon: 0,
        penaltyWon: 0,
        penaltyLost: 0,
        regularLost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        cleanSheets: 0,
        home: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0 },
        away: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0 },
        form: [],
        recentMatches: [],
        yellowCards: 0,
        redCards: 0,
        fairplayScore: 0,
      });
    }

    // Process finished or live matches
    for (const match of compMatches) {
      if (match.status !== "FT" && match.status !== "LIVE") continue;

      const home = statsMap.get(match.homeTeamId);
      const away = statsMap.get(match.awayTeamId);

      const hScore = Number(match.homeScore) || 0;
      const aScore = Number(match.awayScore) || 0;

      // Extract cards from matchEvents
      const mEvents = allEvents.filter((e) => e.matchId === match.id);
      for (const ev of mEvents) {
        if (ev.eventType === "YELLOW_CARD") {
          if (ev.teamId === match.homeTeamId && home) home.yellowCards += 1;
          if (ev.teamId === match.awayTeamId && away) away.yellowCards += 1;
        } else if (ev.eventType === "RED_CARD") {
          if (ev.teamId === match.homeTeamId && home) home.redCards += 1;
          if (ev.teamId === match.awayTeamId && away) away.redCards += 1;
        } else if (ev.eventType === "GOAL" && ev.playerId) {
          const current = allScorerGoalMap.get(ev.playerId) || { playerId: ev.playerId, goals: 0, teamId: ev.teamId };
          current.goals += 1;
          allScorerGoalMap.set(ev.playerId, current);
        }
      }

      // Check DSP cards if present
      const parseDsp = (dspRaw?: string | null) => {
        try {
          return dspRaw ? JSON.parse(dspRaw) : null;
        } catch {
          return null;
        }
      };
      const dspA = parseDsp(match.dspTeamA);
      const dspB = parseDsp(match.dspTeamB);

      if (dspA?.players && Array.isArray(dspA.players)) {
        for (const p of dspA.players) {
          if (p.yellowCard1Minute) home ? (home.yellowCards += 1) : null;
          if (p.yellowCard2Minute) home ? (home.yellowCards += 1) : null;
          if (p.redCardMinute) home ? (home.redCards += 1) : null;
          if (Array.isArray(p.goals)) {
            const count = p.goals.filter((g: any) => g !== "" && g !== undefined && g !== null).length;
            if (count > 0 && p.playerId) {
              const cur = allScorerGoalMap.get(p.playerId) || { playerId: p.playerId, goals: 0, teamId: match.homeTeamId };
              cur.goals += count;
              allScorerGoalMap.set(p.playerId, cur);
            }
          }
        }
      }

      if (dspB?.players && Array.isArray(dspB.players)) {
        for (const p of dspB.players) {
          if (p.yellowCard1Minute) away ? (away.yellowCards += 1) : null;
          if (p.yellowCard2Minute) away ? (away.yellowCards += 1) : null;
          if (p.redCardMinute) away ? (away.redCards += 1) : null;
          if (Array.isArray(p.goals)) {
            const count = p.goals.filter((g: any) => g !== "" && g !== undefined && g !== null).length;
            if (count > 0 && p.playerId) {
              const cur = allScorerGoalMap.get(p.playerId) || { playerId: p.playerId, goals: 0, teamId: match.awayTeamId };
              cur.goals += count;
              allScorerGoalMap.set(p.playerId, cur);
            }
          }
        }
      }

      if (home) {
        home.played += 1;
        home.goalsFor += hScore;
        home.goalsAgainst += aScore;
        home.goalDifference = home.goalsFor - home.goalsAgainst;

        home.home.played += 1;
        home.home.goalsFor += hScore;
        home.home.goalsAgainst += aScore;
        home.home.goalDifference = home.home.goalsFor - home.home.goalsAgainst;

        if (aScore === 0) home.cleanSheets += 1;

        if (hScore > aScore) {
          home.won += 1;
          home.regularWon += 1;
          home.points += 3;
          home.home.won += 1;
          home.home.points += 3;
          home.form.push("W");
          home.recentMatches.push({
            matchId: match.id,
            opponentName: away?.teamName || "Lawan",
            opponentLogo: away?.academyLogo || "",
            isHome: true,
            teamScore: hScore,
            opponentScore: aScore,
            result: "W",
            date: match.matchDate,
          });
        } else if (hScore < aScore) {
          home.lost += 1;
          home.regularLost += 1;
          home.home.lost += 1;
          home.form.push("L");
          home.recentMatches.push({
            matchId: match.id,
            opponentName: away?.teamName || "Lawan",
            opponentLogo: away?.academyLogo || "",
            isHome: true,
            teamScore: hScore,
            opponentScore: aScore,
            result: "L",
            date: match.matchDate,
          });
        } else {
          home.drawn += 1;
          home.points += 1;
          home.home.drawn += 1;
          home.home.points += 1;
          home.form.push("D");
          home.recentMatches.push({
            matchId: match.id,
            opponentName: away?.teamName || "Lawan",
            opponentLogo: away?.academyLogo || "",
            isHome: true,
            teamScore: hScore,
            opponentScore: aScore,
            result: "D",
            date: match.matchDate,
          });
        }
      }

      if (away) {
        away.played += 1;
        away.goalsFor += aScore;
        away.goalsAgainst += hScore;
        away.goalDifference = away.goalsFor - away.goalsAgainst;

        away.away.played += 1;
        away.away.goalsFor += aScore;
        away.away.goalsAgainst += hScore;
        away.away.goalDifference = away.away.goalsFor - away.away.goalsAgainst;

        if (hScore === 0) away.cleanSheets += 1;

        if (aScore > hScore) {
          away.won += 1;
          away.regularWon += 1;
          away.points += 3;
          away.away.won += 1;
          away.away.points += 3;
          away.form.push("W");
          away.recentMatches.push({
            matchId: match.id,
            opponentName: home?.teamName || "Lawan",
            opponentLogo: home?.academyLogo || "",
            isHome: false,
            teamScore: aScore,
            opponentScore: hScore,
            result: "W",
            date: match.matchDate,
          });
        } else if (aScore < hScore) {
          away.lost += 1;
          away.regularLost += 1;
          away.away.lost += 1;
          away.form.push("L");
          away.recentMatches.push({
            matchId: match.id,
            opponentName: home?.teamName || "Lawan",
            opponentLogo: home?.academyLogo || "",
            isHome: false,
            teamScore: aScore,
            opponentScore: hScore,
            result: "L",
            date: match.matchDate,
          });
        } else {
          away.drawn += 1;
          away.points += 1;
          away.away.drawn += 1;
          away.away.points += 1;
          away.form.push("D");
          away.recentMatches.push({
            matchId: match.id,
            opponentName: home?.teamName || "Lawan",
            opponentLogo: home?.academyLogo || "",
            isHome: false,
            teamScore: aScore,
            opponentScore: hScore,
            result: "D",
            date: match.matchDate,
          });
        }
      }
    }

    // Parse competition tieBreakerOrder
    let tieBreakerOrder: string[] = ["H2H", "GD", "GF", "FAIRPLAY"];
    try {
      if (typeof (comp as any).tieBreakerOrder === "string") {
        tieBreakerOrder = JSON.parse((comp as any).tieBreakerOrder);
      } else if (Array.isArray((comp as any).tieBreakerOrder)) {
        tieBreakerOrder = (comp as any).tieBreakerOrder;
      }
    } catch {
      tieBreakerOrder = ["H2H", "GD", "GF", "FAIRPLAY"];
    }

    // Helper: Compare Head-to-Head between two teams
    const compareHeadToHead = (teamAId: string, teamBId: string): number => {
      const directMatches = compMatches.filter(
        (m) =>
          (m.status === "FT" || m.status === "LIVE") &&
          ((m.homeTeamId === teamAId && m.awayTeamId === teamBId) ||
           (m.homeTeamId === teamBId && m.awayTeamId === teamAId))
      );

      if (directMatches.length === 0) return 0;

      let ptsA = 0;
      let ptsB = 0;
      let gdA = 0;

      for (const m of directMatches) {
        const hScore = Number(m.homeScore) || 0;
        const aScore = Number(m.awayScore) || 0;
        const isAHome = m.homeTeamId === teamAId;
        const scoreA = isAHome ? hScore : aScore;
        const scoreB = isAHome ? aScore : hScore;

        gdA += scoreA - scoreB;
        if (scoreA > scoreB) {
          ptsA += 3;
        } else if (scoreB > scoreA) {
          ptsB += 3;
        } else {
          ptsA += 1;
          ptsB += 1;
        }
      }

      if (ptsB !== ptsA) return ptsB - ptsA;
      if (gdA !== 0) return gdA > 0 ? -1 : 1;
      return 0;
    };

    // Calculate fairplay score & slice last 5 form
    const sortedList = Array.from(statsMap.values()).map((t) => {
      t.fairplayScore = t.yellowCards * -1 + t.redCards * -3;
      t.form = t.form.slice(-5);
      return t;
    });

    // Sort by Points -> Configurable Tie Breaker Order (H2H, GD, GF, FAIRPLAY) -> Alphabetical
    sortedList.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;

      for (const rule of tieBreakerOrder) {
        if (rule === "H2H") {
          const h2h = compareHeadToHead(a.teamId, b.teamId);
          if (h2h !== 0) return h2h;
        } else if (rule === "GD") {
          if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
        } else if (rule === "GF") {
          if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
        } else if (rule === "FAIRPLAY") {
          if (b.fairplayScore !== a.fairplayScore) return b.fairplayScore - a.fairplayScore;
        }
      }

      return a.teamName.localeCompare(b.teamName);
    });

    // Assign positions
    sortedList.forEach((row, idx) => {
      row.position = idx + 1;
    });

    resultsByComp.set(comp.id, sortedList);

    // Sync database standings table scoped by (competitionId, teamId)
    for (const row of sortedList) {
      const existing = await db.query.standings.findFirst({
        where: and(eq(standings.competitionId, comp.id), eq(standings.teamId, row.teamId)),
      });

      const dbValues = {
        competitionId: comp.id,
        teamId: row.teamId,
        groupName: row.groupName,
        played: row.played,
        won: row.won,
        drawn: row.drawn,
        lost: row.lost,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        goalDifference: row.goalDifference,
        points: row.points,
      };

      if (existing) {
        await db.update(standings).set(dbValues).where(eq(standings.id, existing.id));
      } else {
        await db.insert(standings).values({
          id: `std-${comp.id}-${row.teamId}`,
          ...dbValues,
        });
      }
    }
  }

  // Flatten or select appropriate standings
  let flatList: TeamComputedStats[] = [];
  if (targetCompetitionId && targetCompetitionId !== "ALL") {
    flatList = resultsByComp.get(targetCompetitionId) || [];
  } else {
    // If specific competition not requested, default to competition with most played matches or all
    const allLists = Array.from(resultsByComp.values());
    flatList = allLists.flat();
  }

  // Global aggregate stats
  const totalMatches = allMatches.filter((m) => m.status === "FT").length;
  const totalGoals = flatList.reduce((acc, r) => acc + r.goalsFor, 0);
  const bestAttack = flatList.length > 0 ? [...flatList].sort((a, b) => b.goalsFor - a.goalsFor)[0] : null;
  const bestDefense = flatList.length > 0 ? [...flatList].filter((t) => t.played > 0).sort((a, b) => a.goalsAgainst - b.goalsAgainst)[0] : null;
  const leader = flatList.length > 0 ? flatList[0] : null;

  // Top scorers from recorded events / dsp
  const topScorersList: any[] = [];
  Array.from(allScorerGoalMap.values())
    .sort((a, b) => b.goals - a.goals)
    .slice(0, 10)
    .forEach((s, idx) => {
      const player = playerMap.get(s.playerId);
      const team = teamMap.get(s.teamId);
      const acad = team?.academyId ? acadMap.get(team.academyId) : null;
      if (player) {
        topScorersList.push({
          rank: idx + 1,
          playerId: s.playerId,
          playerName: player.fullName,
          teamName: team?.name || "Tim Futsal",
          academyLogo: acad?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
          goals: s.goals,
          matches: 1,
        });
      }
    });

  return {
    standings: flatList,
    competitions: allCompetitions.map((c) => {
      let tieBreakerOrder = ["H2H", "GD", "GF", "FAIRPLAY"];
      try {
        if (typeof (c as any).tieBreakerOrder === "string") tieBreakerOrder = JSON.parse((c as any).tieBreakerOrder);
        else if (Array.isArray((c as any).tieBreakerOrder)) tieBreakerOrder = (c as any).tieBreakerOrder;
      } catch {}

      return {
        id: c.id,
        title: c.title,
        season: c.season,
        ageCategory: c.ageCategory,
        format: c.format,
        pointSystem: c.pointSystem,
        tieBreakerOrder,
        teamsCount: resultsByComp.get(c.id)?.length || 0,
        standings: resultsByComp.get(c.id) || [],
      };
    }),
    stats: {
      totalMatches,
      totalGoals,
      avgGoals: totalMatches > 0 ? (totalGoals / totalMatches).toFixed(1) : "0.0",
      leader: leader ? { name: leader.teamName, points: leader.points, logo: leader.academyLogo } : null,
      bestAttack: bestAttack ? { name: bestAttack.teamName, goals: bestAttack.goalsFor, logo: bestAttack.academyLogo } : null,
      bestDefense: bestDefense ? { name: bestDefense.teamName, goalsAgainst: bestDefense.goalsAgainst, logo: bestDefense.academyLogo } : null,
    },
    topScorers: topScorersList,
  };
}

export const standingRoutes = new Elysia({ prefix: "/api/standings" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async ({ query }) => {
    const competitionId = query.competitionId as string | undefined;
    const ageCategory = query.ageCategory as string | undefined;

    const result = await computeStandingsData(competitionId, ageCategory);

    return {
      success: true,
      data: result.standings,
      competitions: result.competitions,
      stats: result.stats,
      topScorers: result.topScorers,
    };
  })
  .post("/recalculate", async ({ headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR"]);
    if ("error" in auth) return auth.error;

    const result = await computeStandingsData();
    return {
      success: true,
      message: "Klasemen berhasil diperbarui dan disinkronkan secara otomatis",
      data: result.standings,
      competitions: result.competitions,
      stats: result.stats,
    };
  });
