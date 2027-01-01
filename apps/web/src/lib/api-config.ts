export interface ApiUrls {
  origin: string;
  base: string;
}

export function normalizeApiUrls(rawUrl?: string | null): ApiUrls {
  const cleaned = (rawUrl || "http://localhost:3001").trim().replace(/\/+$/, "");
  if (cleaned.endsWith("/api")) {
    return {
      origin: cleaned.slice(0, -4),
      base: cleaned,
    };
  }
  return {
    origin: cleaned,
    base: `${cleaned}/api`,
  };
}
