import { db, competitions, competitionMembers } from "../db";
import { eq, and } from "drizzle-orm";

export type CanonicalRole = "SUPERADMIN" | "ORGANIZER_ADMIN" | "OPERATOR" | "ACADEMY_ADMIN" | "PLAYER";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: CanonicalRole;
  academyId?: string | null;
  organizerId?: string | null;
  playerId?: string | null;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable must be set in production");
  }
  return "futsal_dev_jwt_secret_local_only";
}

export function parseBearerToken(authorization?: string | null): string | null {
  if (!authorization || !authorization.startsWith("Bearer ")) return null;
  const token = authorization.slice(7).trim();
  return token || null;
}

export async function extractAuthUser(
  headers: Record<string, string | undefined>,
  jwt: { verify: (token: string) => Promise<any> }
): Promise<AuthUser | null> {
  const token = parseBearerToken(headers.authorization || headers.Authorization);
  if (!token) return null;
  try {
    const payload = await jwt.verify(token);
    if (!payload || !payload.id || !payload.role) return null;
    return {
      id: String(payload.id),
      email: String(payload.email || ""),
      name: String(payload.name || ""),
      role: payload.role as CanonicalRole,
      academyId: payload.academyId ?? null,
      organizerId: payload.organizerId ?? null,
      playerId: payload.playerId ?? null,
    };
  } catch {
    return null;
  }
}

export async function requireRole(
  headers: Record<string, string | undefined>,
  jwt: { verify: (token: string) => Promise<any> },
  set: { status?: number | string },
  allowedRoles: CanonicalRole[]
): Promise<{ user: AuthUser } | { error: { success: false; message: string } }> {
  const user = await extractAuthUser(headers, jwt);
  if (!user) {
    set.status = 401;
    return { error: { success: false, message: "Unauthorized: token tidak ditemukan atau tidak valid" } };
  }
  if (!allowedRoles.includes(user.role)) {
    set.status = 403;
    return { error: { success: false, message: "Forbidden: Anda tidak memiliki hak akses untuk tindakan ini" } };
  }
  return { user };
}

export async function canAccessCompetition(user: AuthUser, competitionId: string): Promise<boolean> {
  if (user.role === "SUPERADMIN") return true;

  const comp = await db.query.competitions.findFirst({
    where: eq(competitions.id, competitionId),
  });
  if (!comp) return false;

  if (user.organizerId && comp.organizerId && user.organizerId === comp.organizerId) {
    return true;
  }

  const membership = await db.query.competitionMembers.findFirst({
    where: and(
      eq(competitionMembers.competitionId, competitionId),
      eq(competitionMembers.userId, user.id)
    ),
  });

  if (!membership) return false;
  if (membership.expiresAt && membership.expiresAt <= new Date().toISOString()) {
    return false;
  }

  return true;
}

export function getPublicApiOrigin(request: Request): string {
  const envOrigin = process.env.PUBLIC_API_ORIGIN?.trim();
  if (envOrigin) return envOrigin.replace(/\/+$/, "");
  try {
    return new URL(request.url).origin;
  } catch {
    return `http://localhost:${process.env.API_PORT || 3001}`;
  }
}

export function getUploadsDir(): string {
  if (process.env.UPLOADS_DIR?.trim()) return process.env.UPLOADS_DIR.trim();
  if (process.env.DATA_DIR?.trim()) return `${process.env.DATA_DIR.trim().replace(/\/+$/, "")}/uploads`;
  if (process.env.VERCEL) return "/tmp/uploads";
  return `${process.cwd()}/public/uploads`;
}
