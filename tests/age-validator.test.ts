import { describe, expect, it } from "bun:test";
import { validatePlayerAge } from "../apps/web/src/lib/age-validator";

describe("Age Validator Unit Tests (Grassroots AAFI Rules)", () => {
  it("should validate eligible U-16 player born in 2010 for 2026 season", () => {
    const result = validatePlayerAge("2010-05-12", "U-16", 2026);
    expect(result.eligible).toBe(true);
    expect(result.age).toBe(16);
    expect(result.maxAge).toBe(16);
    expect(result.birthYear).toBe(2010);
  });

  it("should validate younger player eligible for higher age group (e.g. 14yo in U-16)", () => {
    const result = validatePlayerAge("2012-08-20", "U-16", 2026);
    expect(result.eligible).toBe(true);
    expect(result.age).toBe(14);
  });

  it("should reject player exceeding age category (e.g. 17yo in U-16)", () => {
    const result = validatePlayerAge("2009-03-15", "U-16", 2026);
    expect(result.eligible).toBe(false);
    expect(result.age).toBe(17);
    expect(result.message).toContain("Usia Melebihi Kategori");
  });

  it("should validate U-12 category boundaries", () => {
    // 12yo in 2026 is born in 2014 -> eligible
    expect(validatePlayerAge("2014-01-01", "U-12", 2026).eligible).toBe(true);
    // 13yo in 2026 is born in 2013 -> not eligible for U-12
    expect(validatePlayerAge("2013-12-31", "U-12", 2026).eligible).toBe(false);
  });

  it("should handle empty or invalid date gracefully", () => {
    expect(validatePlayerAge("", "U-16", 2026).eligible).toBe(false);
    expect(validatePlayerAge("invalid-date", "U-16", 2026).eligible).toBe(false);
  });

  it("should allow any age in SENIOR category", () => {
    const result = validatePlayerAge("1995-10-10", "SENIOR", 2026);
    expect(result.eligible).toBe(true);
  });
});
