import { describe, expect, it } from "bun:test";
import type { StandingRow, PointSystemRule } from "../apps/web/src/lib/types";

// Calculation helper mimicking StandingsTable component logic
function calculatePointsAndRank(rows: StandingRow[], rule: PointSystemRule) {
  return rows.map(row => {
    let pts = 0;
    const mn = row.regularWon ?? row.won;
    const mp = row.penaltyWon ?? 0;
    const kp = row.penaltyLost ?? 0;
    const kn = row.regularLost ?? row.lost;

    if (rule === "AAFI_3_2_1_0") {
      // (MN * 3) + (MP * 2) + (KP * 1) + (KN * 0)
      pts = (mn * 3) + (mp * 2) + (kp * 1) + (kn * 0);
    } else {
      // Standard: (Won * 3) + (Drawn * 1)
      pts = (row.won * 3) + (row.drawn * 1);
    }

    const yellow = row.yellowCards ?? 0;
    const red = row.redCards ?? 0;
    const fairplayScore = (yellow * -1) + (red * -3);

    return {
      ...row,
      computedPoints: pts,
      fairplayScore,
    };
  }).sort((a, b) => {
    if (b.computedPoints !== a.computedPoints) return b.computedPoints - a.computedPoints;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return b.fairplayScore - a.fairplayScore;
  });
}

describe("Standings Point System Rules Unit Tests", () => {
  const sampleTeams: StandingRow[] = [
    {
      position: 1,
      teamId: "t-1",
      teamName: "Team A",
      academyLogo: "",
      played: 4,
      won: 3,
      drawn: 1,
      lost: 0,
      regularWon: 2, // 2 * 3 = 6
      penaltyWon: 1, // 1 * 2 = 2
      penaltyLost: 1, // 1 * 1 = 1
      regularLost: 0, // 0 * 0 = 0 -> Total AAFI = 9 pts | Standard = 10 pts
      goalsFor: 12,
      goalsAgainst: 4,
      goalDifference: 8,
      points: 0,
      yellowCards: 2,
      redCards: 0,
    },
    {
      position: 2,
      teamId: "t-2",
      teamName: "Team B",
      academyLogo: "",
      played: 4,
      won: 3,
      drawn: 0,
      lost: 1,
      regularWon: 3, // 3 * 3 = 9
      penaltyWon: 0,
      penaltyLost: 0,
      regularLost: 1, // Total AAFI = 9 pts | Standard = 9 pts
      goalsFor: 10,
      goalsAgainst: 5,
      goalDifference: 5,
      points: 0,
      yellowCards: 1,
      redCards: 0,
    },
  ];

  it("should calculate points accurately under AAFI 3-2-1-0 shootout rule", () => {
    const result = calculatePointsAndRank(sampleTeams, "AAFI_3_2_1_0");
    const teamA = result.find(t => t.teamId === "t-1")!;
    const teamB = result.find(t => t.teamId === "t-2")!;

    // Team A: (2*3) + (1*2) + (1*1) = 6 + 2 + 1 = 9
    expect(teamA.computedPoints).toBe(9);
    // Team B: (3*3) = 9
    expect(teamB.computedPoints).toBe(9);

    // Tie-breaker: Team A has higher goal difference (+8 vs +5) -> Rank 1
    expect(result[0].teamId).toBe("t-1");
  });

  it("should calculate points accurately under FIFA Standard 3-1-0 rule", () => {
    const result = calculatePointsAndRank(sampleTeams, "STANDARD_3_1_0");
    const teamA = result.find(t => t.teamId === "t-1")!;
    const teamB = result.find(t => t.teamId === "t-2")!;

    // Team A: 3 wins * 3 + 1 draw * 1 = 10
    expect(teamA.computedPoints).toBe(10);
    // Team B: 3 wins * 3 + 0 draw = 9
    expect(teamB.computedPoints).toBe(9);

    expect(result[0].teamId).toBe("t-1");
  });

  it("should apply fairplay disciplinary tie-breaker when points and goals are identical", () => {
    const tiedTeams: StandingRow[] = [
      {
        position: 1,
        teamId: "team-fair",
        teamName: "Fair Team",
        academyLogo: "",
        played: 2,
        won: 1,
        drawn: 1,
        lost: 0,
        regularWon: 1,
        penaltyWon: 0,
        penaltyLost: 0,
        regularLost: 0,
        goalsFor: 5,
        goalsAgainst: 2,
        goalDifference: 3,
        points: 0,
        yellowCards: 1, // Fairplay = -1
        redCards: 0,
      },
      {
        position: 2,
        teamId: "team-foul",
        teamName: "Foul Team",
        academyLogo: "",
        played: 2,
        won: 1,
        drawn: 1,
        lost: 0,
        regularWon: 1,
        penaltyWon: 0,
        penaltyLost: 0,
        regularLost: 0,
        goalsFor: 5,
        goalsAgainst: 2,
        goalDifference: 3,
        points: 0,
        yellowCards: 3, // Fairplay = -3 - 3 = -6
        redCards: 1,
      },
    ];

    const result = calculatePointsAndRank(tiedTeams, "STANDARD_3_1_0");
    expect(result[0].teamId).toBe("team-fair");
    expect(result[0].fairplayScore).toBe(-1);
    expect(result[1].fairplayScore).toBe(-6);
  });
});
