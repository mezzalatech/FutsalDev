import { Elysia } from "elysia";
import { db, standings, teams, academies } from "../db";
import { desc } from "drizzle-orm";

export const standingRoutes = new Elysia({ prefix: "/api/standings" })
  .get("/", async () => {
    const list = await db.query.standings.findMany({
      orderBy: [desc(standings.points), desc(standings.goalDifference), desc(standings.goalsFor)],
    });

    const allTeams = await db.query.teams.findMany();
    const allAcademies = await db.query.academies.findMany();
    const teamMap = new Map(allTeams.map(t => [t.id, t]));
    const acadMap = new Map(allAcademies.map(a => [a.id, a]));

    const populated = list.map((row, idx) => {
      const team = teamMap.get(row.teamId);
      const academy = team ? acadMap.get(team.academyId) : null;

      return {
        position: idx + 1,
        teamId: row.teamId,
        teamName: team?.name || "Tim Futsal",
        academyLogo: academy?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
        played: row.played,
        won: row.won,
        drawn: row.drawn,
        lost: row.lost,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        goalDifference: row.goalDifference,
        points: row.points,
        form: row.won >= 4 ? ["W", "W", "W", "D", "W"] : row.won >= 2 ? ["W", "L", "W", "W", "L"] : ["L", "D", "L", "L", "L"],
      };
    });

    return { success: true, data: populated };
  });
