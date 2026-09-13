import { describe, expect, it } from "bun:test";

function generateSingleRoundFixtures(teamIds: string[], competitionId: string) {
  const matches: Array<{ homeId: string; awayId: string; matchCode: string }> = [];
  let count = 1;
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      matches.push({
        homeId: teamIds[i],
        awayId: teamIds[j],
        matchCode: `M-${competitionId}-${count}`,
      });
      count++;
    }
  }
  return matches;
}

describe("Competition Enrollment & Fixture Generator Tests", () => {
  it("should generate exact N*(N-1)/2 fixtures for 6 enrolled teams in Single Round-Robin", () => {
    const teams = ["team-1", "team-2", "team-3", "team-4", "team-5", "team-6"];
    // 6 * 5 / 2 = 15 matches
    const fixtures = generateSingleRoundFixtures(teams, "comp-aafi-u16");
    expect(fixtures.length).toBe(15);
    expect(fixtures[0].homeId).toBe("team-1");
    expect(fixtures[0].awayId).toBe("team-2");
  });

  it("should generate exact 66 matches for 12 enrolled teams", () => {
    const teams = Array.from({ length: 12 }, (_, i) => `team-${i + 1}`);
    // 12 * 11 / 2 = 66 matches
    const fixtures = generateSingleRoundFixtures(teams, "comp-12");
    expect(fixtures.length).toBe(66);
  });

  it("should ensure no team plays against itself", () => {
    const teams = ["A", "B", "C", "D"];
    const fixtures = generateSingleRoundFixtures(teams, "test");
    fixtures.forEach(f => {
      expect(f.homeId).not.toBe(f.awayId);
    });
  });
});
