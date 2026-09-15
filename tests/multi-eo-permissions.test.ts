import { describe, it, expect } from "bun:test";

interface ScopedMember {
  userId: string;
  competitionId: string;
  role: "ORGANIZER_ADMIN" | "MATCH_OPERATOR" | "REFEREE" | "VIEWER";
  expiresAt?: string | null;
}

function checkAccess(
  user: { id: string; role: "SUPERADMIN" | "ORGANIZER_ADMIN" | "OPERATOR" | "ACADEMY_ADMIN" },
  competition: { id: string; organizerId?: string },
  delegatedMembers: ScopedMember[],
  action: "EDIT_COMPETITION" | "INPUT_SCORE" | "SIGN_REPORT" | "VIEW"
): boolean {
  // 1. Superadmin always has full bypass access
  if (user.role === "SUPERADMIN") return true;

  // 2. Find active delegation for this specific competition
  const now = new Date().toISOString();
  const delegation = delegatedMembers.find(
    m => m.userId === user.id && 
         m.competitionId === competition.id && 
         (!m.expiresAt || m.expiresAt > now)
  );

  if (!delegation) return false;

  // 3. Role action matrix
  switch (action) {
    case "EDIT_COMPETITION":
      return delegation.role === "ORGANIZER_ADMIN";
    case "INPUT_SCORE":
      return delegation.role === "ORGANIZER_ADMIN" || delegation.role === "MATCH_OPERATOR";
    case "SIGN_REPORT":
      return delegation.role === "ORGANIZER_ADMIN" || delegation.role === "REFEREE" || delegation.role === "MATCH_OPERATOR";
    case "VIEW":
      return true;
    default:
      return false;
  }
}

describe("Multi-EO & Scoped Authorization Tests", () => {
  const compAafi = { id: "comp-aafi-u16", organizerId: "org-aafi" };
  const compBupatiCup = { id: "comp-bupati-cup", organizerId: "org-bupati" };

  const delegations: ScopedMember[] = [
    { userId: "usr-eo-bupati", competitionId: "comp-bupati-cup", role: "ORGANIZER_ADMIN" },
    { userId: "usr-op-bupati", competitionId: "comp-bupati-cup", role: "MATCH_OPERATOR" },
    { userId: "usr-referee-1", competitionId: "comp-bupati-cup", role: "REFEREE" },
    { userId: "usr-op-aafi", competitionId: "comp-aafi-u16", role: "MATCH_OPERATOR" },
  ];

  it("should allow SUPERADMIN full bypass to any tournament", () => {
    const superadmin = { id: "usr-super", role: "SUPERADMIN" as const };
    expect(checkAccess(superadmin, compAafi, delegations, "EDIT_COMPETITION")).toBe(true);
    expect(checkAccess(superadmin, compBupatiCup, delegations, "EDIT_COMPETITION")).toBe(true);
    expect(checkAccess(superadmin, compBupatiCup, delegations, "INPUT_SCORE")).toBe(true);
  });

  it("should allow EO_ADMIN to edit their own tournament but deny editing other EO tournaments", () => {
    const eoBupati = { id: "usr-eo-bupati", role: "ORGANIZER_ADMIN" as const };
    
    // Own tournament
    expect(checkAccess(eoBupati, compBupatiCup, delegations, "EDIT_COMPETITION")).toBe(true);
    expect(checkAccess(eoBupati, compBupatiCup, delegations, "INPUT_SCORE")).toBe(true);
    
    // Denied on AAFI tournament
    expect(checkAccess(eoBupati, compAafi, delegations, "EDIT_COMPETITION")).toBe(false);
    expect(checkAccess(eoBupati, compAafi, delegations, "INPUT_SCORE")).toBe(false);
  });

  it("should allow MATCH_OPERATOR to input scores only on assigned tournament", () => {
    const opBupati = { id: "usr-op-bupati", role: "OPERATOR" as const };
    
    // Can input score in Bupati Cup
    expect(checkAccess(opBupati, compBupatiCup, delegations, "INPUT_SCORE")).toBe(true);
    // Cannot edit competition format or quota
    expect(checkAccess(opBupati, compBupatiCup, delegations, "EDIT_COMPETITION")).toBe(false);
    // Cannot touch AAFI tournament
    expect(checkAccess(opBupati, compAafi, delegations, "INPUT_SCORE")).toBe(false);
  });

  it("should respect delegation expiration without breaking past access", () => {
    const expiredDelegations: ScopedMember[] = [
      { 
        userId: "usr-op-past", 
        competitionId: "comp-bupati-cup", 
        role: "MATCH_OPERATOR", 
        expiresAt: "2025-01-01T00:00:00Z" // Expired
      }
    ];

    const pastOperator = { id: "usr-op-past", role: "OPERATOR" as const };
    expect(checkAccess(pastOperator, compBupatiCup, expiredDelegations, "INPUT_SCORE")).toBe(false);
  });
});
