import { describe, it, expect } from "bun:test";
import { normalizeApiUrls } from "../apps/web/src/lib/api-config";
import { hasPermission } from "../apps/web/src/lib/stores/auth";

describe("Frontend Security & Config Unit Tests", () => {
  it("hashes and verifies passwords using Bun.password", async () => {
    const hash = await Bun.password.hash("AdminPaser2026!");
    expect(hash).not.toBe("AdminPaser2026!");
    expect(await Bun.password.verify("AdminPaser2026!", hash)).toBe(true);
    expect(await Bun.password.verify("wrong-password", hash)).toBe(false);
  });

  it("normalizes PUBLIC_API_URL consistently", () => {
    expect(normalizeApiUrls(undefined)).toEqual({
      origin: "http://localhost:3001",
      base: "http://localhost:3001/api",
    });
    expect(normalizeApiUrls("https://api.example.com")).toEqual({
      origin: "https://api.example.com",
      base: "https://api.example.com/api",
    });
    expect(normalizeApiUrls("https://api.example.com/")).toEqual({
      origin: "https://api.example.com",
      base: "https://api.example.com/api",
    });
    expect(normalizeApiUrls("https://api.example.com/api")).toEqual({
      origin: "https://api.example.com",
      base: "https://api.example.com/api",
    });
    expect(normalizeApiUrls("https://api.example.com/api/")).toEqual({
      origin: "https://api.example.com",
      base: "https://api.example.com/api",
    });
  });

  it("enforces unified canonical RBAC paths on frontend", () => {
    expect(hasPermission("SUPERADMIN", "/admin/users")).toBe(true);
    expect(hasPermission("ORGANIZER_ADMIN", "/admin/kompetisi")).toBe(true);
    expect(hasPermission("ORGANIZER_ADMIN", "/admin/users")).toBe(false);
    expect(hasPermission("OPERATOR", "/admin/pertandingan")).toBe(true);
    expect(hasPermission("OPERATOR", "/admin/akademi")).toBe(false);
    expect(hasPermission("ACADEMY_ADMIN", "/manager")).toBe(true);
    expect(hasPermission("ACADEMY_ADMIN", "/admin/users")).toBe(false);
    expect(hasPermission("PLAYER", "/player")).toBe(true);
    expect(hasPermission("PLAYER", "/admin")).toBe(false);
    expect(hasPermission("PLAYER", "/manager")).toBe(false);
  });
});
