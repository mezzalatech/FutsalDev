import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type UserRole = 'superadmin' | 'eo' | 'match_comm' | 'manager';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  assignedCompetitionId?: string; // For EO or Match Comm
  assignedAcademyId?: string; // For Manager
  assignedTeamName?: string;
  status: 'active' | 'suspended';
  lastLogin?: string;
  avatarUrl?: string;
}

export interface RoleDefinition {
  id: UserRole;
  label: string;
  badge: string;
  color: string;
  description: string;
  allowedMenus: string[];
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  superadmin: {
    id: 'superadmin',
    label: 'Superadmin AFI',
    badge: 'Superadmin',
    color: 'from-brand-500 to-amber-400 text-navy-950',
    description: 'Akses penuh tanpa batas ke seluruh data, sistem, master, dan manajemen akun.',
    allowedMenus: ['*']
  },
  eo: {
    id: 'eo',
    label: 'Event Organizer (EO)',
    badge: 'Organizer',
    color: 'from-teal-500 to-emerald-400 text-navy-950',
    description: 'Mengelola jadwal, venue, grup, bagan turnamen, dan sponsor kompetisi.',
    allowedMenus: [
      '/admin',
      '/admin/pertandingan',
      '/admin/kompetisi',
      '/admin/jadwal',
      '/admin/venue',
      '/admin/statistik',
      '/admin/reports',
      '/turnamen'
    ]
  },
  match_comm: {
    id: 'match_comm',
    label: 'Match Commissioner / Wasit',
    badge: 'Match Comm',
    color: 'from-amber-500 to-orange-400 text-navy-950',
    description: 'Memverifikasi DSP, menjalankan operator live score, input kartu/gol, dan sahkan berita acara.',
    allowedMenus: [
      '/admin',
      '/admin/pertandingan',
      '/admin/statistik',
      '/admin/disiplin',
      '/admin/officers',
      '/admin/reports'
    ]
  },
  manager: {
    id: 'manager',
    label: 'Manajer Tim / Klub',
    badge: 'Manajer Klub',
    color: 'from-cyan-500 to-blue-400 text-navy-950',
    description: 'Menginput dan mengunci Daftar Susunan Pemain (DSP) skuad sendiri sebelum laga dimulai.',
    allowedMenus: [
      '/manager',
      '/klasemen',
      '/jadwal'
    ]
  }
};

const DEFAULT_USERS: UserAccount[] = [
  {
    id: 'usr_superadmin',
    name: 'Ahmad Faisal (AFI Pusat)',
    email: 'admin@aafi.or.id',
    role: 'superadmin',
    phone: '081234567890',
    status: 'active',
    lastLogin: 'Baru saja'
  },
  {
    id: 'usr_eo_jabodetabek',
    name: 'Budi Santoso (EO Jabodetabek)',
    email: 'eo.jabodetabek@aafi.or.id',
    role: 'eo',
    phone: '081398765432',
    status: 'active',
    lastLogin: '1 jam lalu'
  },
  {
    id: 'usr_match_comm',
    name: 'Hendro Siswanto, S.Pd (Match Comm)',
    email: 'matchcomm.hendro@aafi.or.id',
    role: 'match_comm',
    phone: '081255443322',
    status: 'active',
    lastLogin: '30 menit lalu'
  },
  {
    id: 'usr_manager_zamorano',
    name: 'Coach Rian Permana (Zamorano FC)',
    email: 'manager.zamorano@futsal.id',
    role: 'manager',
    phone: '081809090909',
    assignedAcademyId: 'acad_1',
    assignedTeamName: 'Zamorano Futsal Academy',
    status: 'active',
    lastLogin: '10 menit lalu'
  },
  {
    id: 'usr_manager_anonym',
    name: 'Coach Dimas (Anonym Futsal)',
    email: 'manager.anonym@futsal.id',
    role: 'manager',
    phone: '081912345678',
    assignedAcademyId: 'acad_2',
    assignedTeamName: 'Anonym Futsal Club',
    status: 'active',
    lastLogin: '2 jam lalu'
  }
];

function getInitialUsers(): UserAccount[] {
  if (browser) {
    const saved = localStorage.getItem('futsal_users_data');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse users data from localStorage', e);
      }
    }
  }
  return DEFAULT_USERS;
}

function getInitialActiveUser(): UserAccount {
  if (browser) {
    const savedId = localStorage.getItem('futsal_active_user_id');
    const users = getInitialUsers();
    if (savedId) {
      const found = users.find(u => u.id === savedId);
      if (found) return found;
    }
    return users[0] || DEFAULT_USERS[0];
  }
  return DEFAULT_USERS[0];
}

export const usersStore = writable<UserAccount[]>(getInitialUsers());
export const currentUserStore = writable<UserAccount>(getInitialActiveUser());

if (browser) {
  usersStore.subscribe(users => {
    localStorage.setItem('futsal_users_data', JSON.stringify(users));
  });

  currentUserStore.subscribe(user => {
    if (user) {
      localStorage.setItem('futsal_active_user_id', user.id);
    }
  });
}

// Actions
export const rbacActions = {
  setActiveUser: (userId: string) => {
    usersStore.update(users => {
      const user = users.find(u => u.id === userId);
      if (user) {
        currentUserStore.set(user);
      }
      return users;
    });
  },

  switchRoleQuickly: (role: UserRole) => {
    usersStore.update(users => {
      const match = users.find(u => u.role === role);
      if (match) {
        currentUserStore.set(match);
      } else {
        // Fallback create virtual user
        const def = ROLE_DEFINITIONS[role];
        const virtualUser: UserAccount = {
          id: `usr_${role}_sim`,
          name: `${def.label} (Simulasi)`,
          email: `${role}@aafi.or.id`,
          role: role,
          status: 'active',
          lastLogin: 'Sekarang'
        };
        currentUserStore.set(virtualUser);
      }
      return users;
    });
  },

  addUser: (user: Omit<UserAccount, 'id' | 'lastLogin'>) => {
    const newUser: UserAccount = {
      ...user,
      id: `usr_${Date.now()}`,
      lastLogin: 'Belum pernah login'
    };
    usersStore.update(users => [newUser, ...users]);
    return newUser;
  },

  updateUser: (id: string, updates: Partial<UserAccount>) => {
    usersStore.update(users => {
      const idx = users.findIndex(u => u.id === id);
      if (idx !== -1) {
        users[idx] = { ...users[idx], ...updates };
        currentUserStore.update(curr => curr.id === id ? { ...curr, ...updates } : curr);
      }
      return [...users];
    });
  },

  deleteUser: (id: string) => {
    usersStore.update(users => {
      const filtered = users.filter(u => u.id !== id);
      currentUserStore.update(curr => {
        if (curr.id === id) {
          return filtered[0] || DEFAULT_USERS[0];
        }
        return curr;
      });
      return filtered;
    });
  },

  resetUsersToDefault: () => {
    usersStore.set(DEFAULT_USERS);
    currentUserStore.set(DEFAULT_USERS[0]);
  }
};

export function canAccessPath(role: UserRole, path: string): boolean {
  if (role === 'superadmin') return true;
  const def = ROLE_DEFINITIONS[role];
  if (!def) return false;
  return def.allowedMenus.some(allowed => {
    if (allowed === '*') return true;
    if (path === allowed) return true;
    if (allowed !== '/admin' && path.startsWith(allowed)) return true;
    return false;
  });
}
