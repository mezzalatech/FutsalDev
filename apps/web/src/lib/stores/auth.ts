import { writable } from "svelte/store";

export type UserRole = "SUPERADMIN" | "ORGANIZER_ADMIN" | "OPERATOR" | "ACADEMY_ADMIN" | "PLAYER";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  status: "ACTIVE" | "INACTIVE";
  academyId?: string | null;
  academyName?: string | null;
  organizerId?: string | null;
  organizerName?: string | null;
  assignedEntityName?: string;
  assignedEntityId?: string;
  createdAt?: string;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  academyName?: string | null;
  academyId?: string | null;
  organizerId?: string | null;
  playerId?: string | null;
  assignedTournamentId?: string | null;
  token?: string;
}

function getSavedSession(): UserSession | null {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("pfd_auth_session");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse saved session:", e);
    }
  }
  return null;
}

export const authStore = writable<UserSession | null>(getSavedSession());
export const managedUsersStore = writable<ManagedUser[]>([]);

export const roleDescriptions: Record<
  UserRole,
  { label: string; badgeColor: string; description: string; allowedPaths: string[] }
> = {
  SUPERADMIN: {
    label: "Super Administrator",
    badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    description: "Akses penuh ke semua master data, verifikasi pemain, kompetisi, jadwal, laporan, dan manajemen akun.",
    allowedPaths: ["*"],
  },
  ORGANIZER_ADMIN: {
    label: "Event Organizer (EO)",
    badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    description: "Mengelola kompetisi, jadwal match, venue, sponsor, perangkat laga, dan promosi turnamen.",
    allowedPaths: [
      "/admin",
      "/admin/pertandingan",
      "/admin/kompetisi",
      "/admin/jadwal",
      "/admin/venue",
      "/admin/officers",
      "/admin/disiplin",
      "/admin/statistik",
      "/admin/reports",
      "/admin/berita",
    ],
  },
  OPERATOR: {
    label: "Operator / Wasit",
    badgeColor: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    description: "Validasi DSP, operasikan live score/timer, input kartu, gol & sahkan Berita Acara Pertandingan.",
    allowedPaths: ["/admin/pertandingan", "/admin/reports", "/admin/disiplin", "/admin/statistik"],
  },
  ACADEMY_ADMIN: {
    label: "Manajer Akademi / Tim",
    badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    description: "Input susunan pemain (DSP) tim sendiri sebelum kick-off, pendaftaran pemain, dan mutasi atlet.",
    allowedPaths: ["/manager", "/admin/reports", "/klasemen", "/jadwal"],
  },
  PLAYER: {
    label: "Pemain / Atlet",
    badgeColor: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
    description: "Kelola profil & dokumen pribadi, pantau status verifikasi, dan cetak KTA Digital QR.",
    allowedPaths: ["/player", "/jadwal", "/klasemen"],
  },
};

export function hasPermission(userRole: UserRole | undefined, path: string): boolean {
  if (!userRole) return false;
  if (userRole === "SUPERADMIN") return true;
  const config = roleDescriptions[userRole];
  if (!config) return false;
  if (config.allowedPaths.includes("*")) return true;
  return config.allowedPaths.some((p) => path === p || (p !== "/admin" && path.startsWith(p + "/")));
}

export function getDefaultRouteForRole(role: UserRole | undefined): string {
  switch (role) {
    case "PLAYER":
      return "/player";
    case "ACADEMY_ADMIN":
      return "/manager";
    case "OPERATOR":
      return "/admin/pertandingan";
    default:
      return "/admin";
  }
}

export function setSession(session: UserSession | null) {
  authStore.set(session);
  if (typeof window !== "undefined") {
    if (session) {
      localStorage.setItem("pfd_auth_session", JSON.stringify(session));
    } else {
      localStorage.removeItem("pfd_auth_session");
    }
  }
}

export function logoutUser() {
  setSession(null);
}
