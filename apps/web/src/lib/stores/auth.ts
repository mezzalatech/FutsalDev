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

export const clubAccounts = [
  {
    academyId: "acad-1",
    name: "Official Vamos Futsal Academy",
    academyName: "Vamos Futsal Academy",
    email: "vamos@futsal.id",
    city: "Mataram",
    desc: "Akun Resmi Manajer Vamos (NTB)",
  },
  {
    academyId: "acad-2",
    name: "Official Black Steel Young Stars",
    academyName: "Black Steel Young Stars",
    email: "blacksteel@futsal.id",
    city: "Manokwari",
    desc: "Akun Resmi Manajer Black Steel (Papua Barat)",
  },
  {
    academyId: "acad-3",
    name: "Official Bintang Timur Youth Academy",
    academyName: "Bintang Timur Youth Academy",
    email: "bintangtimur@futsal.id",
    city: "Surabaya",
    desc: "Akun Resmi Manajer BTYA (Jawa Timur)",
  },
  {
    academyId: "acad-4",
    name: "Official Cosmo JNE Futsal Juniors",
    academyName: "Cosmo JNE Futsal Juniors",
    email: "cosmo@futsal.id",
    city: "Jakarta Selatan",
    desc: "Akun Resmi Manajer Cosmo JNE (DKI Jakarta)",
  },
  {
    academyId: "e8ae791b-5491-4fd2-903c-04c927af6e80",
    name: "Official TPFA",
    academyName: "TPFA",
    email: "tpfa@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer TPFA (Tanah Grogot)",
  },
  {
    academyId: "ed02344c-b577-40d0-9943-78e98a110956",
    name: "Official AMYM",
    academyName: "AMYM",
    email: "amym@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer AMYM (Paser)",
  },
  {
    academyId: "50c81580-2618-4922-9ef3-8a3fbe9a3888",
    name: "Official Assalam FC",
    academyName: "Assalam FC",
    email: "assalam@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer Assalam FC",
  },
  {
    academyId: "c7cab901-013a-45cc-8adb-1b2732b4f92c",
    name: "Official Gajah Mada Academy",
    academyName: "Gajah Mada Academy",
    email: "gajahmada@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer Gajah Mada Academy",
  },
  {
    academyId: "0994e5ce-f79a-4d83-ab9d-6283a37cdc43",
    name: "Official Persetapas",
    academyName: "Persetapas",
    email: "persetapas@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer Persetapas",
  },
  {
    academyId: "fca787f8-1433-4c02-b75c-5af8837a8a9e",
    name: "Official RMA Group",
    academyName: "RMA Group",
    email: "rma@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer RMA Group",
  },
  {
    academyId: "49943dd6-3dfc-445c-9bdc-30508b0c9b8a",
    name: "Official SINBA",
    academyName: "SINBA",
    email: "sinba@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer SINBA",
  },
  {
    academyId: "ad3e1481-d211-427e-8afe-05ebd3a16700",
    name: "Official Seratai Academy",
    academyName: "Seratai Academy",
    email: "seratai@futsal.id",
    city: "Kabupaten Paser",
    desc: "Akun Resmi Manajer Seratai Academy",
  },
];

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
    name: "Official Vamos Futsal Academy",
    email: "vamos@futsal.id",
    academyId: "acad-1",
    academyName: "Vamos Futsal Academy",
    desc: "Portal Manajer (Roster Tim, Upload Dokumen, Input DSP)",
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
      academyId: (account as any).academyId,
      academyName: account.academyName,
      token: `token_${role.toLowerCase()}`,
    });
  }
}

export function loginAsClub(clubEmail: string) {
  const club = clubAccounts.find(c => c.email.toLowerCase() === clubEmail.toLowerCase()) || clubAccounts[0];
  authStore.set({
    id: `usr-${club.academyId || club.email}`,
    name: club.name,
    email: club.email,
    role: "ACADEMY_ADMIN",
    academyId: club.academyId,
    academyName: club.academyName,
    token: `token_club_${club.email}`,
  });
}

export function logoutUser() {
  authStore.set(null);
}

