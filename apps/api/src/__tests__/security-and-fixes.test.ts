import { describe, it, expect } from "bun:test";
import { Elysia } from "elysia";
import { parseBearerToken, requireRole } from "../middleware/auth";
import { authRoutes } from "../routes/auth";
import { userRoutes } from "../routes/users";
import { transferRoutes } from "../routes/transfers";
import { competitionRoutes } from "../routes/competitions";
import { db, standings, competitions, teams, academies } from "../db";
import { and, eq } from "drizzle-orm";

describe("API Auth, RBAC, Transfers & Standings Isolation Tests", () => {
  it("parses Bearer tokens safely", () => {
    expect(parseBearerToken(undefined)).toBeNull();
    expect(parseBearerToken("Basic abc")).toBeNull();
    expect(parseBearerToken("Bearer ")).toBeNull();
    expect(parseBearerToken("Bearer tok123")).toBe("tok123");
  });

  it("enforces 401 when missing token and 403 when role is disallowed", async () => {
    const mockJwt = {
      verify: async (tok: string) =>
        tok === "valid-academy"
          ? { id: "u1", email: "m@club.id", name: "Mgr", role: "ACADEMY_ADMIN" }
          : tok === "valid-admin"
            ? { id: "u2", email: "a@paser.dev", name: "Admin", role: "SUPERADMIN" }
            : false,
    };

    const set1: { status?: number } = {};
    const missing = await requireRole({}, mockJwt, set1, ["SUPERADMIN"]);
    expect("error" in missing).toBe(true);
    expect(set1.status).toBe(401);

    const set2: { status?: number } = {};
    const forbidden = await requireRole(
      { authorization: "Bearer valid-academy" },
      mockJwt,
      set2,
      ["SUPERADMIN"]
    );
    expect("error" in forbidden).toBe(true);
    expect(set2.status).toBe(403);

    const set3: { status?: number } = {};
    const allowed = await requireRole(
      { authorization: "Bearer valid-admin" },
      mockJwt,
      set3,
      ["SUPERADMIN"]
    );
    expect("user" in allowed).toBe(true);
  });

  it("protects mutation endpoints with JWT and returns hashed-login session", async () => {
    const app = new Elysia()
      .use(authRoutes)
      .use(userRoutes)
      .use(transferRoutes)
      .use(competitionRoutes);

    const unauthUsers = await app.handle(new Request("http://localhost/api/users"));
    expect(unauthUsers.status).toBe(401);

    const unauthComp = await app.handle(
      new Request("http://localhost/api/competitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Unauthorized", season: "2026", ageCategory: "U16" }),
      })
    );
    expect(unauthComp.status).toBe(401);

    const unauthClubAccounts = await app.handle(
      new Request("http://localhost/api/auth/club-accounts")
    );
    expect(unauthClubAccounts.status).toBe(401);

    const badLogin = await app.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@paserfutsal.dev", password: "wrong" }),
      })
    );
    expect(badLogin.status).toBe(401);

    const okLogin = await app.handle(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "admin@paserfutsal.dev",
          password: process.env.SUPERADMIN_PASSWORD || "AdminPaser2026!",
        }),
      })
    );
    expect(okLogin.status).toBe(200);
    const loginJson = (await okLogin.json()) as any;
    expect(loginJson.success).toBe(true);
    expect(typeof loginJson.data.token).toBe("string");
    expect(loginJson.data.user.role).toBe("SUPERADMIN");

    const authHeaders = { Authorization: `Bearer ${loginJson.data.token}` };

    const usersRes = await app.handle(
      new Request("http://localhost/api/users", { headers: authHeaders })
    );
    expect(usersRes.status).toBe(200);
    const usersJson = (await usersRes.json()) as any;
    expect(usersJson.success).toBe(true);
    expect(usersJson.data.length).toBeGreaterThan(0);
    expect(usersJson.data[0].passwordHash).toBeUndefined();

    const transfersRes = await app.handle(
      new Request("http://localhost/api/transfers", { headers: authHeaders })
    );
    expect(transfersRes.status).toBe(200);
    const transfersJson = (await transfersRes.json()) as any;
    expect(transfersJson.success).toBe(true);
  });

  it("isolates standings rows by (competitionId, teamId)", async () => {
    const compA = "test-comp-iso-a";
    const compB = "test-comp-iso-b";
    const acadId = "test-acad-iso";
    const teamId = "test-team-iso";

    await db.insert(academies).values({
      id: acadId,
      name: "Test Iso Academy",
      slug: `test-iso-${Date.now()}`,
      ownerName: "Owner",
      phone: "0812",
      email: "iso@test.dev",
      address: "Addr",
      city: "Paser",
      province: "Kaltim",
    });
    await db.insert(teams).values({
      id: teamId,
      academyId: acadId,
      name: "Test Iso Team",
      ageCategory: "U16",
      headCoach: "Coach",
    });
    await db.insert(competitions).values([
      { id: compA, title: "Iso A", season: "2026", ageCategory: "U16" },
      { id: compB, title: "Iso B", season: "2026", ageCategory: "U16" },
    ]);

    try {
      await db.insert(standings).values([
        { id: "std-iso-a", competitionId: compA, teamId, points: 9, played: 3, won: 3, drawn: 0, lost: 0, goalsFor: 9, goalsAgainst: 1, goalDifference: 8 },
        { id: "std-iso-b", competitionId: compB, teamId, points: 1, played: 2, won: 0, drawn: 1, lost: 1, goalsFor: 2, goalsAgainst: 4, goalDifference: -2 },
      ]);

      const rowA = await db.query.standings.findFirst({
        where: and(eq(standings.competitionId, compA), eq(standings.teamId, teamId)),
      });
      const rowB = await db.query.standings.findFirst({
        where: and(eq(standings.competitionId, compB), eq(standings.teamId, teamId)),
      });

      expect(rowA?.points).toBe(9);
      expect(rowB?.points).toBe(1);
    } finally {
      await db.delete(standings).where(eq(standings.teamId, teamId));
      await db.delete(competitions).where(eq(competitions.id, compA));
      await db.delete(competitions).where(eq(competitions.id, compB));
      await db.delete(teams).where(eq(teams.id, teamId));
      await db.delete(academies).where(eq(academies.id, acadId));
    }
  });
});
