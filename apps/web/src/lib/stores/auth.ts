import { writable } from "svelte/store";

export type UserRole = "SUPERADMIN" | "EO" | "MATCH_COMM" | "TEAM_MANAGER" | "OPERATOR" | "ACADEMY_ADMIN";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  status: "ACTIVE" | "INACTIVE";
  assignedEntityName?: string; // Nama Klub atau Nama Turnamen EO
  assignedEntityId?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  academyName?: string;
  academyId?: string;
  assignedTournamentId?: string;
  token?: string;
}

export const initialManagedUsers: ManagedUser[] = [
  {
    id: "usr-sa-1",
    name: "Achmad Reza Fahlefi",
    email: "superadmin@aafi.or.id",
    role: "SUPERADMIN",
    phone: "0853-5055-4113",
    status: "ACTIVE",
    assignedEntityName: "Asosiasi Futsal Indonesia (AFI) Paser",
    createdAt: "2026-01-10",
  },
  {
    id: "usr-eo-1",
    name: "Together Event Organizer",
    email: "eo.together@aafi.or.id",
    role: "EO",
    phone: "0812-3456-7890",
    status: "ACTIVE",
    assignedEntityName: "LIGA AAFI PASER 2026",
    createdAt: "2026-02-01",
  },
  {
    id: "usr-mc-1",
    name: "Drs. H. Bambang Suherman",
    email: "matchcomm.paser@aafi.or.id",
    role: "MATCH_COMM",
    phone: "0821-9876-5432",
    status: "ACTIVE",
    assignedEntityName: "Perangkat Wasit & Match Comm Paser",
    createdAt: "2026-02-15",
  },
  // --- 10 OFFICIAL AKUN AKADEMI & MANAJER TIM ---
  {
    id: "usr-tm-tpfa",
    name: "Coach Budi Santoso (TPFA)",
    email: "tpfa@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0813-1122-3344",
    status: "ACTIVE",
    assignedEntityName: "TPFA Futsal Academy",
    assignedEntityId: "acad-tpfa",
    createdAt: "2026-03-01",
  },
  {
    id: "usr-tm-gm",
    name: "Coach Hendra Wijaya (Gajah Mada)",
    email: "gajahmada@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0813-5566-7788",
    status: "ACTIVE",
    assignedEntityName: "Gajah Mada Academy",
    assignedEntityId: "acad-gm",
    createdAt: "2026-03-02",
  },
  {
    id: "usr-tm-amym",
    name: "Manager Doni (AMYM)",
    email: "amym@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0812-9911-2233",
    status: "ACTIVE",
    assignedEntityName: "AMYM Futsal Academy",
    assignedEntityId: "acad-amym",
    createdAt: "2026-03-03",
  },
  {
    id: "usr-tm-assalam",
    name: "Coach Faisal (Assalam FC)",
    email: "assalam@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0813-7788-9900",
    status: "ACTIVE",
    assignedEntityName: "Assalam FC Academy",
    assignedEntityId: "acad-assalam",
    createdAt: "2026-03-04",
  },
  {
    id: "usr-tm-rma",
    name: "Manager Ricky (RMA Group)",
    email: "rmagroup@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0812-4455-6677",
    status: "ACTIVE",
    assignedEntityName: "RMA Group Futsal",
    assignedEntityId: "acad-rma",
    createdAt: "2026-03-05",
  },
  {
    id: "usr-tm-persetapas",
    name: "Coach Herman (Persetapas)",
    email: "persetapas@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0815-6677-8899",
    status: "ACTIVE",
    assignedEntityName: "Persetapas Young",
    assignedEntityId: "acad-persetapas",
    createdAt: "2026-03-06",
  },
  {
    id: "usr-tm-vamos",
    name: "Coach Aryanto (Vamos Academy)",
    email: "vamosacademy@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0812-3456-7890",
    status: "ACTIVE",
    assignedEntityName: "Vamos Futsal Academy",
    assignedEntityId: "acad-1",
    createdAt: "2026-03-07",
  },
  {
    id: "usr-tm-blacksteel",
    name: "Manager Yohan (Black Steel)",
    email: "blacksteelyouth@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0813-9876-5432",
    status: "ACTIVE",
    assignedEntityName: "Black Steel Young Stars",
    assignedEntityId: "acad-2",
    createdAt: "2026-03-08",
  },
  {
    id: "usr-tm-bintangtimur",
    name: "Coach Dimas (Bintang Timur)",
    email: "btyouth@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0811-2233-4455",
    status: "ACTIVE",
    assignedEntityName: "Bintang Timur Youth Academy",
    assignedEntityId: "acad-3",
    createdAt: "2026-03-09",
  },
  {
    id: "usr-tm-cosmo",
    name: "Coach Ricky (Cosmo JNE)",
    email: "cosmojunior@futsal.id",
    role: "TEAM_MANAGER",
    phone: "0812-9988-7766",
    status: "ACTIVE",
    assignedEntityName: "Cosmo JNE Futsal Juniors",
    assignedEntityId: "acad-4",
    createdAt: "2026-03-10",
  },
];

// Helper to read initial session from localStorage on client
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
export const managedUsersStore = writable<ManagedUser[]>(initialManagedUsers);

export const roleDescriptions: Record<UserRole, { label: string; badgeColor: string; description: string; allowedPaths: string[] }> = {
  SUPERADMIN: {
    label: "Super Administrator (AFI)",
    badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    description: "Akses penuh ke semua master data, verifikasi pemain, kompetisi, jadwal, laporan, dan manajemen akun.",
    allowedPaths: ["*"],
  },
  EO: {
    label: "Event Organizer (EO)",
    badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    description: "Mengelola kompetisi khusus, jadwal match, venue, sponsor & promosi turnamen.",
    allowedPaths: ["/admin", "/admin/pertandingan", "/admin/kompetisi", "/admin/venue", "/admin/statistik", "/admin/reports"],
  },
  MATCH_COMM: {
    label: "Match Commissioner & Wasit",
    badgeColor: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    description: "Validasi & kunci DSP, operasikan live score/timer, input kartu, gol & sahkan Berita Acara Pertandingan.",
    allowedPaths: ["/admin/pertandingan", "/admin/reports", "/admin/disiplin", "/admin/statistik"],
  },
  TEAM_MANAGER: {
    label: "Manajer Tim / Klub",
    badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    description: "Input susunan pemain (DSP) tim sendiri sebelum kick-off, manajemen jersey, dan lihat jadwal tim.",
    allowedPaths: ["/manager", "/admin/reports", "/klasemen", "/jadwal"],
  },
  OPERATOR: {
    label: "Operator Wasit",
    badgeColor: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    description: "Operator timer dan score sheet laga.",
    allowedPaths: ["/admin/pertandingan", "/admin/reports"],
  },
  ACADEMY_ADMIN: {
    label: "Admin Akademi",
    badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    description: "Portal Manajer Klub.",
    allowedPaths: ["/manager", "/klasemen"],
  },
};

export const clubAccounts = [
  {
    academyId: "acad-tpfa",
    name: "Official TPFA",
    academyName: "TPFA Futsal Academy",
    email: "tpfa@futsal.id",
    city: "Tanah Grogot, Paser",
    desc: "Akun Resmi Manajer TPFA (Tanah Grogot)",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-gm",
    name: "Official Gajah Mada Academy",
    academyName: "Gajah Mada Academy",
    email: "gajahmada@futsal.id",
    city: "Tanah Grogot, Paser",
    desc: "Akun Resmi Manajer Gajah Mada Academy",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-amym",
    name: "Official AMYM",
    academyName: "AMYM Futsal Academy",
    email: "amym@futsal.id",
    city: "Tanah Grogot, Paser",
    desc: "Akun Resmi Manajer AMYM (Paser)",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-assalam",
    name: "Official Assalam FC",
    academyName: "Assalam FC Academy",
    email: "assalam@futsal.id",
    city: "Tanah Grogot, Paser",
    desc: "Akun Resmi Manajer Assalam FC",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-rma",
    name: "Official RMA Group",
    academyName: "RMA Group Futsal",
    email: "rmagroup@futsal.id",
    city: "Tanah Grogot, Paser",
    desc: "Akun Resmi Manajer RMA Group Futsal",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-persetapas",
    name: "Official Persetapas",
    academyName: "Persetapas Young",
    email: "persetapas@futsal.id",
    city: "Tanah Grogot, Paser",
    desc: "Akun Resmi Manajer Persetapas Young",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-1",
    name: "Official Vamos Academy",
    academyName: "Vamos Futsal Academy",
    email: "vamosacademy@futsal.id",
    city: "Mataram, NTB",
    desc: "Akun Resmi Manajer Vamos Academy",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-2",
    name: "Official Black Steel Young",
    academyName: "Black Steel Young Stars",
    email: "blacksteelyouth@futsal.id",
    city: "Manokwari, Papua Barat",
    desc: "Akun Resmi Manajer Black Steel Young Stars",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-3",
    name: "Official Bintang Timur",
    academyName: "Bintang Timur Youth Academy",
    email: "btyouth@futsal.id",
    city: "Surabaya, Jawa Timur",
    desc: "Akun Resmi Manajer Bintang Timur Youth",
    defaultPassword: "klub123",
  },
  {
    academyId: "acad-4",
    name: "Official Cosmo JNE",
    academyName: "Cosmo JNE Futsal Juniors",
    email: "cosmojunior@futsal.id",
    city: "Jakarta Selatan, DKI",
    desc: "Akun Resmi Manajer Cosmo JNE Juniors",
    defaultPassword: "klub123",
  },
];

export const demoAccounts = [
  {
    role: "SUPERADMIN" as UserRole,
    name: "Super Admin AFI Paser",
    email: "superadmin@aafi.or.id",
    desc: "👑 Akses penuh (Master data, verifikasi pemain, kompetisi, user)",
    target: "/admin",
  },
  {
    role: "EO" as UserRole,
    name: "Together Event Organizer",
    email: "eo.together@aafi.or.id",
    desc: "🎪 Event Organizer (Jadwal, venue, promotor EO & sponsor)",
    target: "/admin/kompetisi",
  },
  {
    role: "MATCH_COMM" as UserRole,
    name: "Drs. H. Bambang (Match Comm)",
    email: "matchcomm.paser@aafi.or.id",
    desc: "⚖️ Pengawas Laga & Wasit (Kunci DSP, Berita Acara Laga, Skor, Kartu)",
    target: "/admin/pertandingan",
  },
  {
    role: "TEAM_MANAGER" as UserRole,
    name: "Official TPFA (Manajer Tim)",
    email: "tpfa@futsal.id",
    academyId: "acad-tpfa",
    academyName: "TPFA Futsal Academy",
    desc: "🛡️ Manajer Tim (Input DSP Mobile/Tablet sebelum Kick-off)",
    target: "/manager",
  },
];

export function hasPermission(userRole: UserRole | undefined, path: string): boolean {
  if (!userRole) return false;
  if (userRole === "SUPERADMIN") return true;
  const config = roleDescriptions[userRole];
  if (!config) return true;
  if (config.allowedPaths.includes("*")) return true;
  return config.allowedPaths.some(p => path === p || path.startsWith(p + "/"));
}

export function loginAsRole(role: UserRole) {
  loginAsDemo(role);
}

export function loginAsDemo(role: UserRole) {
  const account = demoAccounts.find(a => a.role === role) || demoAccounts[0];
  setSession({
    id: "usr-" + role.toLowerCase(),
    name: account.name,
    email: account.email,
    role: account.role,
    academyId: (account as any).academyId,
    academyName: (account as any).academyName,
    token: `token_${role.toLowerCase()}`,
  });
}

export function loginAsClub(clubEmail: string) {
  const club = clubAccounts.find(c => c.email.toLowerCase() === clubEmail.toLowerCase()) || clubAccounts[0];
  setSession({
    id: `usr-${club.academyId || club.email}`,
    name: club.name,
    email: club.email,
    role: "TEAM_MANAGER",
    academyId: club.academyId,
    academyName: club.academyName,
    token: `token_club_${club.email}`,
  });
}

export function loginByAcademyId(academyId: string) {
  const club = clubAccounts.find(c => c.academyId === academyId);
  if (club) {
    loginAsClub(club.email);
  }
}

export function syncAcademyAccounts(academiesList: any[]) {
  managedUsersStore.update(currentUsers => {
    const existingEntityIds = new Set(currentUsers.filter(u => u.role === "TEAM_MANAGER").map(u => u.assignedEntityId));
    const newUsers: ManagedUser[] = [...currentUsers];

    academiesList.forEach((acad, idx) => {
      if (!existingEntityIds.has(acad.id)) {
        const emailSlug = acad.slug ? acad.slug.replace(/-/g, "") : `club${idx + 1}`;
        newUsers.push({
          id: `usr-tm-${acad.id}`,
          name: `${acad.ownerName || acad.coachName || 'Official'} (${acad.name})`,
          email: acad.email || `${emailSlug}@futsal.id`,
          role: "TEAM_MANAGER",
          phone: acad.phone || "0812-3456-7890",
          status: "ACTIVE",
          assignedEntityName: acad.name,
          assignedEntityId: acad.id,
          createdAt: new Date().toISOString().split("T")[0],
        });
      }
    });

    return newUsers;
  });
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

export function addManagedUser(user: Omit<ManagedUser, "id" | "createdAt">) {
  managedUsersStore.update(list => [
    ...list,
    {
      ...user,
      id: `usr-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString().split("T")[0],
    },
  ]);
}

export function deleteManagedUser(id: string) {
  managedUsersStore.update(list => list.filter(u => u.id !== id));
}

export function updateManagedUser(id: string, updates: Partial<ManagedUser>) {
  managedUsersStore.update(list => list.map(u => u.id === id ? { ...u, ...updates } : u));
}


