import { describe, it, expect } from "bun:test";
import { Elysia } from "elysia";
import { parseBearerToken, requireRole } from "../middleware/auth";
import { authRoutes } from "../routes/auth";
import { userRoutes } from "../routes/users";
import { transferRoutes } from "../routes/transfers";
import { competitionRoutes } from "../routes/competitions";
import { playerRoutes } from "../routes/players";
import { competitionRosterRoutes, canProgressSchoolLevel } from "../routes/competition-rosters";
import { db, standings, competitions, teams, academies, players, users, competitionRosters } from "../db";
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

  it("supports PLAYER self-registration, WebP photo, RBAC isolation, and re-verification on identity edit", async () => {
    const app = new Elysia().use(authRoutes).use(playerRoutes).use(userRoutes);
    const email = `player-test-${Date.now()}@paser.dev`;
    const nisn = `99${Date.now().toString().slice(-8)}`;
    const allTeams = await db.query.teams.findMany();
    const u16Team = allTeams.find((t) => t.ageCategory === "U16") || allTeams[0];
    expect(u16Team).toBeDefined();

    let createdUserId = "";
    let createdPlayerId = "";

    try {
      // 1. Reject ineligible age (> 16 for U16)
      const tooOldRes = await app.handle(
        new Request("http://localhost/api/auth/register-player", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password: "PlayerPassword123!",
            teamId: u16Team.id,
            fullName: "Pemain Terlalu Tua",
            birthPlace: "Paser",
            birthDate: "2000-01-01",
            jerseyNumber: 9,
            position: "PIVOT",
          }),
        })
      );
      expect(tooOldRes.status).toBe(400);

      // 2. Register valid PLAYER with small WebP data URL and Drive doc link
      const smallWebp = "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=";
      const regRes = await app.handle(
        new Request("http://localhost/api/auth/register-player", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password: "PlayerPassword123!",
            phone: "081234567890",
            teamId: u16Team.id,
            fullName: "Atlet Uji Mandiri",
            nisn,
            birthPlace: "Tanah Grogot",
            birthDate: "2011-05-10",
            jerseyNumber: 11,
            position: "FLANK",
            photoUrl: smallWebp,
            documentDriveUrl: "https://drive.google.com/drive/folders/test-doc",
          }),
        })
      );
      expect(regRes.status).toBe(201);
      const regJson = (await regRes.json()) as any;
      expect(regJson.success).toBe(true);
      expect(regJson.data.user.role).toBe("PLAYER");
      expect(regJson.data.player.verificationStatus).toBe("PENDING");

      createdUserId = regJson.data.user.id;
      createdPlayerId = regJson.data.player.id;
      const playerHeaders = { Authorization: `Bearer ${regJson.data.token}` };

      // 3. Duplicate NISN must be rejected with 409
      const dupRes = await app.handle(
        new Request("http://localhost/api/auth/register-player", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: `other-${email}`,
            password: "PlayerPassword123!",
            teamId: u16Team.id,
            fullName: "Duplikat NISN",
            nisn,
            birthPlace: "Paser",
            birthDate: "2011-05-10",
            jerseyNumber: 12,
            position: "GK",
          }),
        })
      );
      expect(dupRes.status).toBe(409);

      // 4. PLAYER can view own profile, cannot verify or access /api/users
      const meRes = await app.handle(
        new Request("http://localhost/api/players/me", { headers: playerHeaders })
      );
      expect(meRes.status).toBe(200);

      const selfApproveRes = await app.handle(
        new Request(`http://localhost/api/players/${createdPlayerId}/verify`, {
          method: "PATCH",
          headers: { ...playerHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({ verificationStatus: "APPROVED" }),
        })
      );
      expect(selfApproveRes.status).toBe(403);

      const usersForbidden = await app.handle(
        new Request("http://localhost/api/users", { headers: playerHeaders })
      );
      expect(usersForbidden.status).toBe(403);

      // 5. SUPERADMIN approves player; identity edit by player resets status to PENDING
      const adminLogin = await app.handle(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "admin@paserfutsal.dev",
            password: process.env.SUPERADMIN_PASSWORD || "AdminPaser2026!",
          }),
        })
      );
      const adminToken = ((await adminLogin.json()) as any).data.token;
      const approveRes = await app.handle(
        new Request(`http://localhost/api/players/${createdPlayerId}/verify`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ verificationStatus: "APPROVED" }),
        })
      );
      expect(approveRes.status).toBe(200);

      const editIdentityRes = await app.handle(
        new Request("http://localhost/api/players/me", {
          method: "PATCH",
          headers: { ...playerHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({ fullName: "Atlet Uji Mandiri Revisi" }),
        })
      );
      expect(editIdentityRes.status).toBe(200);
      const editJson = (await editIdentityRes.json()) as any;
      expect(editJson.data.verificationStatus).toBe("PENDING");
    } finally {
      if (createdUserId) await db.delete(users).where(eq(users.id, createdUserId));
      if (createdPlayerId) await db.delete(players).where(eq(players.id, createdPlayerId));
    }
  });

  it("supports school tournaments, prevents double-team per competition, enforces SD->SMP->SMA progression, and preserves history", async () => {
    expect(canProgressSchoolLevel("SD", "SMP")).toBe(true);
    expect(canProgressSchoolLevel("SMP", "SMA")).toBe(true);
    expect(canProgressSchoolLevel("SMA", "SMP")).toBe(false);
    expect(canProgressSchoolLevel("SMP", "SD")).toBe(false);

    const app = new Elysia()
      .use(authRoutes)
      .use(playerRoutes)
      .use(competitionRosterRoutes);

    const ts = Date.now();
    const smpAcadId = `test-sch-smp-${ts}`;
    const smaAcadId = `test-sch-sma-${ts}`;
    const smpTeamId = `test-tm-smp-${ts}`;
    const smaTeamId = `test-tm-sma-${ts}`;
    const compSmpId = `test-comp-smp-${ts}`;
    const compSmaId = `test-comp-sma-${ts}`;
    const email = `student-${ts}@paser.dev`;

    let createdUserId = "";
    let createdPlayerId = "";

    await db.insert(academies).values([
      { id: smpAcadId, name: "SMPN Test 1", slug: `smpn-test-${ts}`, ownerName: "Pembina", phone: "0812", email: "smp@test.dev", address: "Addr", city: "Paser", province: "Kaltim", entityType: "SCHOOL" },
      { id: smaAcadId, name: "SMAN Test 1", slug: `sman-test-${ts}`, ownerName: "Pembina", phone: "0812", email: "sma@test.dev", address: "Addr", city: "Paser", province: "Kaltim", entityType: "SCHOOL" },
    ]);
    await db.insert(teams).values([
      { id: smpTeamId, academyId: smpAcadId, name: "SMPN Test 1", ageCategory: "U16", headCoach: "Guru" },
      { id: smaTeamId, academyId: smaAcadId, name: "SMAN Test 1", ageCategory: "U18", headCoach: "Guru" },
    ]);
    await db.insert(competitions).values([
      { id: compSmpId, title: "Piala SMP Test", season: "2026", ageCategory: "U16", schoolLevel: "SMP", status: "REGISTRATION_OPEN" },
      { id: compSmaId, title: "Piala SMA Test", season: "2029", ageCategory: "U18", schoolLevel: "SMA", status: "REGISTRATION_OPEN" },
    ]);

    try {
      // 1. Register player currently at SMP
      const regRes = await app.handle(
        new Request("http://localhost/api/auth/register-player", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password: "StudentPassword123!",
            teamId: smpTeamId,
            fullName: "Siswa Berprestasi",
            nisn: `88${ts.toString().slice(-8)}`,
            birthPlace: "Paser",
            birthDate: "2011-03-01",
            jerseyNumber: 7,
            position: "FLANK",
            schoolLevel: "SMP",
            currentSchoolId: smpAcadId,
          }),
        })
      );
      expect(regRes.status).toBe(201);
      const regJson = (await regRes.json()) as any;
      createdUserId = regJson.data.user.id;
      createdPlayerId = regJson.data.player.id;
      const pHeaders = { Authorization: `Bearer ${regJson.data.token}`, "Content-Type": "application/json" };

      // 2. Join SMP tournament -> 201 PENDING
      const joinSmp = await app.handle(
        new Request("http://localhost/api/competition-rosters", {
          method: "POST",
          headers: pHeaders,
          body: JSON.stringify({
            competitionId: compSmpId,
            teamId: smpTeamId,
            jerseyNumber: 10,
            schoolLevel: "SMP",
            supportingDocUrl: "https://drive.google.com/file/d/smp-card",
          }),
        })
      );
      expect(joinSmp.status).toBe(201);
      const smpRosterId = ((await joinSmp.json()) as any).data.id;

      // 3. Cannot join SAME tournament again for another team/school -> 409
      const doubleJoin = await app.handle(
        new Request("http://localhost/api/competition-rosters", {
          method: "POST",
          headers: pHeaders,
          body: JSON.stringify({
            competitionId: compSmpId,
            teamId: smaTeamId,
            jerseyNumber: 8,
            schoolLevel: "SMP",
          }),
        })
      );
      expect(doubleJoin.status).toBe(409);

      // 4. Cannot downgrade SMP -> SD -> 400
      const downgrade = await app.handle(
        new Request("http://localhost/api/players/me", {
          method: "PATCH",
          headers: pHeaders,
          body: JSON.stringify({ schoolLevel: "SD" }),
        })
      );
      expect(downgrade.status).toBe(400);

      // 5. Superadmin approves SMP roster, player upgrades SMP -> SMA, joins SMA tournament
      const adminLogin = await app.handle(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "admin@paserfutsal.dev",
            password: process.env.SUPERADMIN_PASSWORD || "AdminPaser2026!",
          }),
        })
      );
      const adminToken = ((await adminLogin.json()) as any).data.token;

      const selfVerifyRoster = await app.handle(
        new Request(`http://localhost/api/competition-rosters/${smpRosterId}/verify`, {
          method: "PATCH",
          headers: pHeaders,
          body: JSON.stringify({ status: "APPROVED" }),
        })
      );
      expect(selfVerifyRoster.status).toBe(403);

      const adminVerifyRoster = await app.handle(
        new Request(`http://localhost/api/competition-rosters/${smpRosterId}/verify`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ status: "APPROVED" }),
        })
      );
      expect(adminVerifyRoster.status).toBe(200);

      const upgrade = await app.handle(
        new Request("http://localhost/api/players/me", {
          method: "PATCH",
          headers: pHeaders,
          body: JSON.stringify({ schoolLevel: "SMA", currentSchoolId: smaAcadId }),
        })
      );
      expect(upgrade.status).toBe(200);

      const joinSma = await app.handle(
        new Request("http://localhost/api/competition-rosters", {
          method: "POST",
          headers: pHeaders,
          body: JSON.stringify({
            competitionId: compSmaId,
            teamId: smaTeamId,
            jerseyNumber: 14,
            schoolLevel: "SMA",
            supportingDocUrl: "https://drive.google.com/file/d/sma-card",
          }),
        })
      );
      expect(joinSma.status).toBe(201);

      // 6. Both SMP (APPROVED) and SMA (PENDING) history entries remain intact
      const historyRes = await app.handle(
        new Request("http://localhost/api/competition-rosters/me", { headers: pHeaders })
      );
      const historyJson = (await historyRes.json()) as any;
      expect(historyJson.data.length).toBe(2);
      const levels = historyJson.data.map((r: any) => r.schoolLevel).sort();
      expect(levels).toEqual(["SMA", "SMP"]);
    } finally {
      if (createdPlayerId) {
        await db.delete(competitionRosters).where(eq(competitionRosters.playerId, createdPlayerId));
      }
      if (createdUserId) await db.delete(users).where(eq(users.id, createdUserId));
      if (createdPlayerId) await db.delete(players).where(eq(players.id, createdPlayerId));
      await db.delete(competitions).where(eq(competitions.id, compSmpId));
      await db.delete(competitions).where(eq(competitions.id, compSmaId));
      await db.delete(teams).where(eq(teams.id, smpTeamId));
      await db.delete(teams).where(eq(teams.id, smaTeamId));
      await db.delete(academies).where(eq(academies.id, smpAcadId));
      await db.delete(academies).where(eq(academies.id, smaAcadId));
    }
  });
});
