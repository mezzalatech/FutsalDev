export interface AgeValidationResult {
  eligible: boolean;
  age: number;
  maxAge: number;
  birthYear: number;
  naturalCategory: string;
  targetCategory: string;
  isPlayingUp: boolean;
  playingUpDiff: number;
  message: string;
}

export function parseMaxAgeFromCategory(ageCategory: string): number {
  if (!ageCategory) return 16;
  const upper = ageCategory.toUpperCase().trim();
  if (upper === "SENIOR" || upper === "OPEN" || upper === "UMUM") return 99;
  
  // Extract number e.g. "U-13" -> 13, "U16" -> 16, "KU 14" -> 14
  const match = upper.match(/\d+/);
  if (match) {
    return parseInt(match[0], 10);
  }
  return 16;
}

export function getNaturalCategory(age: number): string {
  if (age <= 8) return "U8";
  if (age <= 10) return "U10";
  if (age <= 12) return "U12";
  if (age <= 13) return "U13";
  if (age <= 14) return "U14";
  if (age <= 15) return "U15";
  if (age <= 16) return "U16";
  if (age <= 17) return "U17";
  if (age <= 18) return "U18";
  if (age <= 20) return "U20";
  if (age <= 23) return "U23";
  return "SENIOR";
}

export function validatePlayerAge(birthDateStr: string, ageCategory = "U16", seasonYear = 2026): AgeValidationResult {
  if (!birthDateStr) {
    return {
      eligible: false,
      age: 0,
      maxAge: 16,
      birthYear: 0,
      naturalCategory: "U16",
      targetCategory: ageCategory,
      isPlayingUp: false,
      playingUpDiff: 0,
      message: "Tanggal lahir wajib diisi",
    };
  }

  const birthDate = new Date(birthDateStr);
  const birthYear = birthDate.getFullYear();
  if (isNaN(birthYear)) {
    return {
      eligible: false,
      age: 0,
      maxAge: 16,
      birthYear: 0,
      naturalCategory: "U16",
      targetCategory: ageCategory,
      isPlayingUp: false,
      playingUpDiff: 0,
      message: "Format tanggal lahir tidak valid",
    };
  }

  const age = seasonYear - birthYear;
  const maxAge = parseMaxAgeFromCategory(ageCategory);
  const naturalCategory = getNaturalCategory(age);
  const isPlayingUp = age < maxAge && maxAge < 99 && (maxAge - age) >= 1;
  const playingUpDiff = isPlayingUp ? maxAge - age : 0;

  // Rule 1: Age cannot exceed maximum allowed age
  if (age > maxAge) {
    return {
      eligible: false,
      age,
      maxAge,
      birthYear,
      naturalCategory,
      targetCategory: ageCategory,
      isPlayingUp: false,
      playingUpDiff: 0,
      message: `⛔ Usia Melebihi Kategori! Atlet berusia ${age} tahun (kelahiran ${birthYear}). Batas maksimal ${ageCategory} adalah ${maxAge} tahun (minimal kelahiran ${seasonYear - maxAge}). Berkas tidak dapat disimpan.`,
    };
  }

  // Rule 2: Minimum age threshold (at least 6 years old)
  if (age < 6) {
    return {
      eligible: false,
      age,
      maxAge,
      birthYear,
      naturalCategory,
      targetCategory: ageCategory,
      isPlayingUp: false,
      playingUpDiff: 0,
      message: `⚠️ Usia pemain terlalu dini (${age} tahun). Minimal usia adalah 6 tahun.`,
    };
  }

  if (isPlayingUp) {
    return {
      eligible: true,
      age,
      maxAge,
      birthYear,
      naturalCategory,
      targetCategory: ageCategory,
      isPlayingUp: true,
      playingUpDiff,
      message: `🚀 Pemain Naik Kategori (Playing Up)! Usia asli ${age} tahun (${naturalCategory}) bermain di divisi ${ageCategory}. Lolos verifikasi regulasi.`,
    };
  }

  return {
    eligible: true,
    age,
    maxAge,
    birthYear,
    naturalCategory,
    targetCategory: ageCategory,
    isPlayingUp: false,
    playingUpDiff: 0,
    message: `✅ Usia memenuhi syarat (${age} tahun, Kategori ${ageCategory}).`,
  };
}
