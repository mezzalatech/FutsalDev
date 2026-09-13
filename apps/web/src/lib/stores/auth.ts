import { writable } from "svelte/store";

export type UserRole = "SUPERADMIN" | "OPERATOR" | "ACADEMY_ADMIN";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  academyName?: string;
  academyId?: string;
  token?: string;
}

// Initial session: default Superadmin for seamless demo
const initialSession: UserSession = {
  id: "usr-1",
  name: "Super Admin AAFI",
  email: "admin@aafinasional.org",
  role: "SUPERADMIN",
  token: "demo_jwt_token_superadmin_2026",
};

export const authStore = writable<UserSession | null>(initialSession);

export const demoAccounts = [
  {
    role: "SUPERADMIN" as UserRole,
    name: "Super Admin AAFI",
    email: "admin@aafinasional.org",
    desc: "Akses penuh (Liga, Verifikasi, Berita, Pengurus)",
    target: "/admin",
  },
  {
    role: "OPERATOR" as UserRole,
    name: "Operator Wasit Cibubur",
    email: "operator@aafinasional.org",
    desc: "Live Match Score Sheet & QR Scanner Meja Wasit",
    target: "/admin/pertandingan",
  },
  {
    role: "ACADEMY_ADMIN" as UserRole,
    name: "Coach Aryanto (Manager)",
    email: "vamos@futsal.id",
    academyName: "Vamos Futsal Academy",
    desc: "Portal Manajer (Roster Tim, Upload Dokumen, KTA Atlet)",
    target: "/manager",
  },
];

export function loginAsRole(role: UserRole) {
  loginAsDemo(role);
}

export function loginAsDemo(role: UserRole) {
  const account = demoAccounts.find(a => a.role === role);
  if (account) {
    authStore.set({
      id: "usr-" + role.toLowerCase(),
      name: account.name,
      email: account.email,
      role: account.role,
      academyName: account.academyName,
      token: `token_${role.toLowerCase()}`,
    });
  }
}

export function logoutUser() {
  authStore.set(null);
}
