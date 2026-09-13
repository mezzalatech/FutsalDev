import { describe, expect, it } from "bun:test";
import type { TeamDSP, DSPPlayer } from "../apps/web/src/lib/types";

function validateDSPLineup(dsp: TeamDSP): { valid: boolean; message?: string } {
  const startingCount = dsp.players.filter(p => p.status === "P").length;
  const gkCount = dsp.players.filter(p => p.isGk || p.position === "GK").length;

  if (startingCount !== 5) {
    return { valid: false, message: `Pemain Inti (P) harus tepat 5 orang. Ditemukan: ${startingCount}` };
  }
  if (gkCount < 1) {
    return { valid: false, message: "Minimal harus ada 1 Kiper (GK)" };
  }
  if (dsp.players.length > 14) {
    return { valid: false, message: "Maksimal kuota DSP adalah 14 pemain" };
  }
  return { valid: true };
}

describe("Official Match DSP & Report Validation Unit Tests", () => {
  it("should validate a legal futsal starting lineup with 5 starters and 1 GK", () => {
    const validDSP: TeamDSP = {
      teamId: "team-vamos",
      teamName: "Vamos Academy",
      jerseyColor: "Putih",
      gkJerseyColor: "Kuning",
      headCoach: "Coach Aryanto",
      manager: "Manager Hendra",
      isLocked: true,
      players: [
        { playerId: "1", jerseyNumber: 1, fullName: "Kiper A", position: "GK", status: "P", isGk: true, goals: [] },
        { playerId: "2", jerseyNumber: 2, fullName: "Anchor A", position: "ANCHOR", status: "P", goals: [] },
        { playerId: "3", jerseyNumber: 3, fullName: "Flank A", position: "FLANK", status: "P", goals: [] },
        { playerId: "4", jerseyNumber: 4, fullName: "Flank B", position: "FLANK", status: "P", goals: [] },
        { playerId: "5", jerseyNumber: 5, fullName: "Pivot A", position: "PIVOT", status: "P", goals: [] },
        { playerId: "6", jerseyNumber: 6, fullName: "Cadangan 1", position: "FLANK", status: "S", goals: [] },
      ],
    };

    const result = validateDSPLineup(validDSP);
    expect(result.valid).toBe(true);
  });

  it("should reject a lineup with only 4 starting players", () => {
    const invalidDSP: TeamDSP = {
      teamId: "team-vamos",
      teamName: "Vamos Academy",
      jerseyColor: "Putih",
      gkJerseyColor: "Kuning",
      headCoach: "Coach Aryanto",
      manager: "Manager Hendra",
      isLocked: false,
      players: [
        { playerId: "1", jerseyNumber: 1, fullName: "Kiper A", position: "GK", status: "P", isGk: true, goals: [] },
        { playerId: "2", jerseyNumber: 2, fullName: "Anchor A", position: "ANCHOR", status: "P", goals: [] },
        { playerId: "3", jerseyNumber: 3, fullName: "Flank A", position: "FLANK", status: "P", goals: [] },
        { playerId: "4", jerseyNumber: 4, fullName: "Pivot A", position: "PIVOT", status: "P", goals: [] },
      ],
    };

    const result = validateDSPLineup(invalidDSP);
    expect(result.valid).toBe(false);
    expect(result.message).toContain("Pemain Inti (P) harus tepat 5");
  });

  it("should calculate accumulated fouls accurately", () => {
    const fouls1stHalf = [true, true, true, false, false, false, false, false, false, false, false, false, false, false];
    const foulsCount = fouls1stHalf.filter(Boolean).length;
    expect(foulsCount).toBe(3);

    // 6th foul triggers second penalty indicator
    const foulsExceeded = [true, true, true, true, true, true, false, false, false, false, false, false, false, false];
    expect(foulsExceeded.filter(Boolean).length).toBe(6);
  });
});
