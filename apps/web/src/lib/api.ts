import { writable } from "svelte/store";
import { env } from "$env/dynamic/public";
import { normalizeApiUrls } from "./api-config";
import type { Academy, Match, StandingRow, TopScorer, Article, Player, Team, Competition, MasterAgeCategory, MasterCoachLicense, TeamOfficial, Venue, Organizer, CompetitionMember, PlayerTransfer, SchoolLevel, CompetitionRosterItem } from "./types";
import { mockMatches, mockStandings, mockTopScorers, mockArticles, mockAcademies, mockPlayers, mockTeams, mockCompetitions, mockVenues } from "./mock-data";

const urls = normalizeApiUrls(env.PUBLIC_API_URL);
export const API_ORIGIN = urls.origin;
export const API_BASE = urls.base;

export const apiOfflineStore = writable<boolean>(false);

export function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("pfd_auth_session");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.token) {
          headers["Authorization"] = `Bearer ${parsed.token}`;
        }
      }
    } catch {
      // ignore invalid session JSON
    }
  }
  return headers;
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const existingHeaders: Record<string, string> = {};
  if (init?.headers) {
    if (init.headers instanceof Headers) {
      init.headers.forEach((value, key) => { existingHeaders[key] = value; });
    } else if (Array.isArray(init.headers)) {
      for (const [key, value] of init.headers) existingHeaders[key] = value;
    } else {
      Object.assign(existingHeaders, init.headers);
    }
  }

  try {
    const res = await globalThis.fetch(input, {
      ...init,
      headers: getAuthHeaders(existingHeaders),
    });
    apiOfflineStore.set(false);
    return res;
  } catch (err) {
    apiOfflineStore.set(true);
    throw err;
  }
}

function getDeletedMatchIds(): string[] {
  if (typeof localStorage !== "undefined") {
    try {
      return JSON.parse(localStorage.getItem("futsal_deleted_matches") || "[]");
    } catch {
      return [];
    }
  }
  return [];
}

export async function fetchMatches(): Promise<Match[]> {
  const deletedIds = getDeletedMatchIds();
  try {
    const res = await apiFetch(`${API_BASE}/matches`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      return json.data.filter((m: Match) => !deletedIds.includes(m.id));
    }
    return mockMatches.filter(m => !deletedIds.includes(m.id));
  } catch {
    return mockMatches.filter(m => !deletedIds.includes(m.id));
  }
}

export async function createMatchApi(matchData: any): Promise<Match | null> {
  try {
    const res = await apiFetch(`${API_BASE}/matches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(matchData),
    });
    if (!res.ok) throw new Error("Create match error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / createMatchApi failed:", err);
    return null;
  }
}

export async function updateMatchApi(id: string, matchData: any): Promise<Match | null> {
  try {
    const res = await apiFetch(`${API_BASE}/matches/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(matchData),
    });
    if (!res.ok) throw new Error("Update match error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / updateMatchApi failed:", err);
    return null;
  }
}

export async function deleteMatchApi(id: string): Promise<boolean> {
  if (typeof localStorage !== "undefined") {
    try {
      const deletedIds = JSON.parse(localStorage.getItem("futsal_deleted_matches") || "[]");
      if (!deletedIds.includes(id)) {
        deletedIds.push(id);
        localStorage.setItem("futsal_deleted_matches", JSON.stringify(deletedIds));
      }
    } catch {}
  }

  try {
    const res = await apiFetch(`${API_BASE}/matches/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("Offline API mode / deleteMatchApi failed:", err);
    return false;
  }
}

export async function submitMatchDspApi(matchId: string, teamSide: "teamA" | "teamB", dsp: any, reportDetails?: any): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/matches/${matchId}/dsp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamSide, dsp, reportDetails }),
    });
    return res.ok;
  } catch (err) {
    console.warn("Offline mode / submitMatchDspApi failed:", err);
    return false;
  }
}

export async function fetchMatchDspApi(matchId: string): Promise<any | null> {
  try {
    const res = await apiFetch(`${API_BASE}/matches/${matchId}/dsp`);
    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}

export async function fetchClubAccountsApi(): Promise<any[]> {
  try {
    const res = await apiFetch(`${API_BASE}/auth/club-accounts`);
    if (!res.ok) return [];
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchStandings(params?: { competitionId?: string; ageCategory?: string }): Promise<StandingRow[]> {
  try {
    const searchParams = new URLSearchParams();
    if (params?.competitionId) searchParams.set("competitionId", params.competitionId);
    if (params?.ageCategory) searchParams.set("ageCategory", params.ageCategory);
    const qs = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await apiFetch(`${API_BASE}/standings${qs}`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return mockStandings;
  } catch {
    return mockStandings;
  }
}

export async function fetchFullStandings(params?: { competitionId?: string; ageCategory?: string }): Promise<{
  standings: StandingRow[];
  competitions: any[];
  stats: {
    totalMatches: number;
    totalGoals: number;
    avgGoals: string;
    leader: { name: string; points: number; logo: string } | null;
    bestAttack: { name: string; goals: number; logo: string } | null;
    bestDefense: { name: string; goalsAgainst: number; logo: string } | null;
  };
  topScorers: TopScorer[];
}> {
  try {
    const searchParams = new URLSearchParams();
    if (params?.competitionId) searchParams.set("competitionId", params.competitionId);
    if (params?.ageCategory) searchParams.set("ageCategory", params.ageCategory);
    const qs = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const res = await apiFetch(`${API_BASE}/standings${qs}`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success) {
      return {
        standings: Array.isArray(json.data) ? json.data : [],
        competitions: Array.isArray(json.competitions) ? json.competitions : [],
        stats: json.stats || {
          totalMatches: 0,
          totalGoals: 0,
          avgGoals: "0.0",
          leader: null,
          bestAttack: null,
          bestDefense: null,
        },
        topScorers: Array.isArray(json.topScorers) ? json.topScorers : [],
      };
    }
    return {
      standings: mockStandings,
      competitions: [],
      stats: { totalMatches: 0, totalGoals: 0, avgGoals: "0.0", leader: null, bestAttack: null, bestDefense: null },
      topScorers: mockTopScorers,
    };
  } catch {
    return {
      standings: mockStandings,
      competitions: [],
      stats: { totalMatches: 0, totalGoals: 0, avgGoals: "0.0", leader: null, bestAttack: null, bestDefense: null },
      topScorers: mockTopScorers,
    };
  }
}

export async function fetchAcademies(): Promise<Academy[]> {
  try {
    const res = await apiFetch(`${API_BASE}/academies`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return mockAcademies;
  } catch {
    return mockAcademies;
  }
}

export async function createAcademyApi(academy: Partial<Academy>): Promise<Academy | null> {
  try {
    const res = await apiFetch(`${API_BASE}/academies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(academy),
    });
    if (!res.ok) throw new Error("Create academy error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / createAcademyApi failed:", err);
    return null;
  }
}

export async function updateAcademyApi(id: string, updates: Partial<Academy>): Promise<Academy | null> {
  try {
    const res = await apiFetch(`${API_BASE}/academies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error("Update academy error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / updateAcademyApi failed:", err);
    return null;
  }
}

export async function deleteAcademyApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/academies/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("Offline API mode / deleteAcademyApi failed:", err);
    return false;
  }
}

export async function fetchTeams(): Promise<Team[]> {
  try {
    const res = await apiFetch(`${API_BASE}/academies/teams/all`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return mockTeams;
  } catch {
    return mockTeams;
  }
}

export async function createTeamApi(academyId: string, team: Partial<Team>): Promise<Team | null> {
  try {
    const res = await apiFetch(`${API_BASE}/academies/${academyId}/teams`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(team),
    });
    if (!res.ok) throw new Error("Create team error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / createTeamApi failed:", err);
    return null;
  }
}

export async function updateTeamApi(teamId: string, updates: Partial<Team>): Promise<Team | null> {
  try {
    const res = await apiFetch(`${API_BASE}/academies/teams/${teamId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error("Update team error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / updateTeamApi failed:", err);
    return null;
  }
}

export async function deleteTeamApi(teamId: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/academies/teams/${teamId}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("Offline API mode / deleteTeamApi failed:", err);
    return false;
  }
}

export async function fetchCompetitions(): Promise<Competition[]> {
  try {
    const res = await apiFetch(`${API_BASE}/competitions`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return mockCompetitions;
  } catch {
    return mockCompetitions;
  }
}

export async function createCompetitionApi(comp: Partial<Competition>): Promise<Competition | null> {
  try {
    const res = await apiFetch(`${API_BASE}/competitions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(comp),
    });
    if (!res.ok) throw new Error("Create competition error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / createCompetitionApi failed:", err);
    return null;
  }
}

export async function updateCompetitionApi(id: string, updates: Partial<Competition>): Promise<Competition | null> {
  try {
    const res = await apiFetch(`${API_BASE}/competitions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error("Update competition error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / updateCompetitionApi failed:", err);
    return null;
  }
}

export async function deleteCompetitionApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/competitions/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("Offline API mode / deleteCompetitionApi failed:", err);
    return false;
  }
}

export async function fetchPlayers(): Promise<Player[]> {
  try {
    const res = await apiFetch(`${API_BASE}/players`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return mockPlayers;
  } catch {
    return mockPlayers;
  }
}

export async function createPlayerApi(playerData: Partial<Player>): Promise<Player | null> {
  try {
    const res = await apiFetch(`${API_BASE}/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(playerData),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || "Gagal menyimpan pemain");
    }
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("createPlayerApi failed:", err);
    throw err;
  }
}

export async function updatePlayerApi(playerId: string, updates: Partial<Player>): Promise<Player | null> {
  try {
    const res = await apiFetch(`${API_BASE}/players/${playerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || "Gagal memperbarui pemain");
    }
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("updatePlayerApi failed:", err);
    throw err;
  }
}

export async function deletePlayerApi(playerId: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/players/${playerId}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("deletePlayerApi failed:", err);
    return false;
  }
}

export async function importPlayersBulkApi(items: any[]): Promise<{ success: boolean; data?: Player[]; message?: string; updatedCount?: number; insertedCount?: number }> {
  try {
    const res = await apiFetch(`${API_BASE}/players/bulk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal mengimpor data");
    return json;
  } catch (err: any) {
    console.warn("importPlayersBulkApi failed:", err);
    throw err;
  }
}

export async function deduplicatePlayersApi(): Promise<{ success: boolean; message: string; deletedCount?: number; totalRemaining?: number }> {
  try {
    const res = await apiFetch(`${API_BASE}/players/deduplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal deduplikasi data");
    return json;
  } catch (err: any) {
    console.warn("deduplicatePlayersApi failed:", err);
    throw err;
  }
}

export async function fetchArticles(): Promise<Article[]> {
  try {
    const res = await apiFetch(`${API_BASE}/articles`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return mockArticles;
  } catch {
    return mockArticles;
  }
}

export async function updateMatchScoreApi(matchId: string, homeScore: number, awayScore: number, status: string, minute: number) {
  try {
    await apiFetch(`${API_BASE}/matches/${matchId}/score`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ homeScore, awayScore, status, currentMinute: minute }),
    });
  } catch (err) {
    console.warn("Offline API mode:", err);
  }
}

export async function verifyPlayerApi(playerId: string, status: "APPROVED" | "REJECTED") {
  try {
    await apiFetch(`${API_BASE}/players/${playerId}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus: status }),
    });
  } catch (err) {
    console.warn("Offline API mode:", err);
  }
}

export async function fetchAgeCategories(): Promise<MasterAgeCategory[]> {
  try {
    const res = await apiFetch(`${API_BASE}/age-categories`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function createAgeCategoryApi(category: Partial<MasterAgeCategory>): Promise<MasterAgeCategory | null> {
  try {
    const res = await apiFetch(`${API_BASE}/age-categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(category),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal membuat kategori usia");
    return json.data;
  } catch (err: any) {
    console.warn("createAgeCategoryApi failed:", err);
    throw err;
  }
}

export async function updateAgeCategoryApi(id: string, updates: Partial<MasterAgeCategory>): Promise<MasterAgeCategory | null> {
  try {
    const res = await apiFetch(`${API_BASE}/age-categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal memperbarui kategori usia");
    return json.data;
  } catch (err: any) {
    console.warn("updateAgeCategoryApi failed:", err);
    throw err;
  }
}

export async function deleteAgeCategoryApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/age-categories/${id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal menghapus kategori usia");
    return true;
  } catch (err: any) {
    console.warn("deleteAgeCategoryApi failed:", err);
    throw err;
  }
}

export async function fetchCoachLicenses(): Promise<MasterCoachLicense[]> {
  try {
    const res = await apiFetch(`${API_BASE}/coach-licenses`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function createCoachLicenseApi(license: Partial<MasterCoachLicense>): Promise<MasterCoachLicense | null> {
  try {
    const res = await apiFetch(`${API_BASE}/coach-licenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(license),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal membuat lisensi kepelatihan");
    return json.data;
  } catch (err: any) {
    console.warn("createCoachLicenseApi failed:", err);
    throw err;
  }
}

export async function updateCoachLicenseApi(id: string, updates: Partial<MasterCoachLicense>): Promise<MasterCoachLicense | null> {
  try {
    const res = await apiFetch(`${API_BASE}/coach-licenses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal memperbarui lisensi kepelatihan");
    return json.data;
  } catch (err: any) {
    console.warn("updateCoachLicenseApi failed:", err);
    throw err;
  }
}

export async function deleteCoachLicenseApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/coach-licenses/${id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal menghapus lisensi kepelatihan");
    return true;
  } catch (err: any) {
    console.warn("deleteCoachLicenseApi failed:", err);
    throw err;
  }
}

export async function fetchOfficials(): Promise<TeamOfficial[]> {
  try {
    const res = await apiFetch(`${API_BASE}/officials`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function createOfficialApi(official: Partial<TeamOfficial>): Promise<TeamOfficial | null> {
  try {
    const res = await apiFetch(`${API_BASE}/officials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(official),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal mendaftarkan official");
    return json.data;
  } catch (err: any) {
    console.warn("createOfficialApi failed:", err);
    throw err;
  }
}

export async function updateOfficialApi(id: string, updates: Partial<TeamOfficial>): Promise<TeamOfficial | null> {
  try {
    const res = await apiFetch(`${API_BASE}/officials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal memperbarui data official");
    return json.data;
  } catch (err: any) {
    console.warn("updateOfficialApi failed:", err);
    throw err;
  }
}

export async function deleteOfficialApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/officials/${id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal menghapus official");
    return true;
  } catch (err: any) {
    console.warn("deleteOfficialApi failed:", err);
    throw err;
  }
}

export async function importOfficialsBulkApi(items: any[]): Promise<{ success: boolean; data?: TeamOfficial[]; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/officials/bulk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Gagal mengimpor data official");
    return json;
  } catch (err: any) {
    console.warn("importOfficialsBulkApi failed:", err);
    throw err;
  }
}

export async function verifyOfficialApi(id: string, status: "APPROVED" | "REJECTED" | "PENDING", notes?: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/officials/${id}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus: status, verificationNotes: notes }),
    });
    return res.ok;
  } catch (err) {
    console.warn("verifyOfficialApi failed:", err);
    return false;
  }
}

export async function fetchVenues(): Promise<Venue[]> {
  try {
    const res = await apiFetch(`${API_BASE}/venues`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return mockVenues;
  } catch {
    return mockVenues;
  }
}

export async function createVenueApi(venue: Partial<Venue>): Promise<Venue | null> {
  try {
    const res = await apiFetch(`${API_BASE}/venues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(venue),
    });
    if (!res.ok) throw new Error("Create venue error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / createVenueApi failed:", err);
    return null;
  }
}

export async function updateVenueApi(id: string, updates: Partial<Venue>): Promise<Venue | null> {
  try {
    const res = await apiFetch(`${API_BASE}/venues/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error("Update venue error");
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("Offline API mode / updateVenueApi failed:", err);
    return null;
  }
}

export async function deleteVenueApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/venues/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("Offline API mode / deleteVenueApi failed:", err);
    return false;
  }
}

export async function fetchOfficers(): Promise<any[]> {
  try {
    const res = await apiFetch(`${API_BASE}/officers`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function createOfficerApi(officer: any): Promise<any | null> {
  try {
    const res = await apiFetch(`${API_BASE}/officers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(officer),
    });
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("createOfficerApi failed:", err);
    return null;
  }
}

export async function updateOfficerApi(id: string, updates: any): Promise<any | null> {
  try {
    const res = await apiFetch(`${API_BASE}/officers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("updateOfficerApi failed:", err);
    return null;
  }
}

export async function deleteOfficerApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/officers/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("deleteOfficerApi failed:", err);
    return false;
  }
}

export async function fetchDisciplinary(): Promise<any[]> {
  try {
    const res = await apiFetch(`${API_BASE}/disciplinary`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function createDisciplinaryApi(record: any): Promise<any | null> {
  try {
    const res = await apiFetch(`${API_BASE}/disciplinary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("createDisciplinaryApi failed:", err);
    return null;
  }
}

export async function deleteDisciplinaryApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/disciplinary/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("deleteDisciplinaryApi failed:", err);
    return false;
  }
}

export async function createMatchEventApi(matchId: string, event: { teamId: string; playerId: string; eventType: "GOAL" | "OWN_GOAL" | "YELLOW_CARD" | "RED_CARD"; minute: number }) {
  try {
    const res = await apiFetch(`${API_BASE}/matches/${matchId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    });
    return await res.json();
  } catch (err) {
    console.warn("createMatchEventApi failed:", err);
    return null;
  }
}

// ORGANIZERS API (Multi-EO)
export async function fetchOrganizers(): Promise<Organizer[]> {
  try {
    const res = await apiFetch(`${API_BASE}/organizers`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function createOrganizerApi(org: Partial<Organizer>): Promise<Organizer | null> {
  try {
    const res = await apiFetch(`${API_BASE}/organizers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(org),
    });
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("createOrganizerApi failed:", err);
    return null;
  }
}

export async function updateOrganizerApi(id: string, updates: Partial<Organizer>): Promise<Organizer | null> {
  try {
    const res = await apiFetch(`${API_BASE}/organizers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("updateOrganizerApi failed:", err);
    return null;
  }
}

export async function deleteOrganizerApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/organizers/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("deleteOrganizerApi failed:", err);
    return false;
  }
}

// COMPETITION MEMBERS / DELEGATION API
export async function fetchCompetitionMembers(competitionId: string): Promise<CompetitionMember[]> {
  try {
    const res = await apiFetch(`${API_BASE}/competition-members/competition/${competitionId}`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function assignCompetitionMemberApi(member: { competitionId: string; userId: string; role?: string; expiresAt?: string }): Promise<CompetitionMember | null> {
  try {
    const res = await apiFetch(`${API_BASE}/competition-members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(member),
    });
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.warn("assignCompetitionMemberApi failed:", err);
    return null;
  }
}

export async function removeCompetitionMemberApi(id: string): Promise<boolean> {
  try {
    const res = await apiFetch(`${API_BASE}/competition-members/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (err) {
    console.warn("removeCompetitionMemberApi failed:", err);
    return false;
  }
}

// USERS (SUPERADMIN RBAC) API
export async function fetchUsersApi(): Promise<{ success: boolean; data: any[]; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/users`);
    return await res.json();
  } catch {
    return { success: false, data: [], message: "Server API tidak dapat dihubungi" };
  }
}

export async function createUserApi(user: {
  name: string;
  email: string;
  password?: string;
  role: string;
  phone?: string;
  academyId?: string | null;
  organizerId?: string | null;
  status?: "ACTIVE" | "INACTIVE";
}): Promise<{ success: boolean; data?: any; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

export async function updateUserApi(
  id: string,
  updates: Record<string, any>
): Promise<{ success: boolean; data?: any; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

export async function deleteUserApi(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/users/${id}`, {
      method: "DELETE",
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

// PLAYER TRANSFERS API
export async function fetchTransfers(): Promise<PlayerTransfer[]> {
  try {
    const res = await apiFetch(`${API_BASE}/transfers`);
    if (!res.ok) throw new Error("API error");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) return json.data;
    return [];
  } catch {
    return [];
  }
}

export async function createTransferApi(
  payload: Omit<PlayerTransfer, "id" | "status" | "playerName" | "playerPhoto" | "jerseyNumber" | "position" | "birthDate">
): Promise<{ success: boolean; data?: PlayerTransfer; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/transfers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

export async function updateTransferStatusApi(
  id: string,
  status: "PENDING" | "APPROVED" | "REJECTED",
  notes?: string
): Promise<{ success: boolean; data?: PlayerTransfer; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/transfers/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, notes }),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

// PLAYER SELF-REGISTRATION & PORTAL API
export async function registerPlayerAccountApi(payload: {
  email: string;
  password: string;
  phone?: string;
  teamId: string;
  fullName: string;
  nickname?: string;
  nisn?: string;
  birthPlace: string;
  birthDate: string;
  jerseyNumber: number;
  position: "GK" | "ANCHOR" | "FLANK" | "PIVOT";
  schoolLevel?: SchoolLevel;
  currentSchoolId?: string;
  photoUrl?: string;
  documentDriveUrl?: string;
  documentAkteUrl?: string;
  documentKkUrl?: string;
  documentNisnUrl?: string;
}): Promise<{ success: boolean; data?: { token: string; user: any; player: Player }; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/auth/register-player`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

export async function fetchMyPlayerProfileApi(): Promise<{ success: boolean; data?: Player & { ageCategory?: string }; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/players/me`);
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

export async function updateMyPlayerProfileApi(
  updates: Partial<{
    teamId: string;
    fullName: string;
    nickname: string;
    nisn: string;
    birthPlace: string;
    birthDate: string;
    jerseyNumber: number;
    position: "GK" | "ANCHOR" | "FLANK" | "PIVOT";
    schoolLevel: SchoolLevel;
    currentSchoolId: string | null;
    photoUrl: string;
    documentDriveUrl: string;
    documentAkteUrl: string;
    documentKkUrl: string;
    documentNisnUrl: string;
  }>
): Promise<{ success: boolean; data?: Player & { ageCategory?: string; currentSchoolName?: string | null }; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/players/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

// COMPETITION ROSTERS API (Turnamen Sekolah & Riwayat SD -> SMP -> SMA)
export async function fetchMyCompetitionRostersApi(): Promise<CompetitionRosterItem[]> {
  try {
    const res = await apiFetch(`${API_BASE}/competition-rosters/me`);
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchPendingCompetitionRostersApi(): Promise<CompetitionRosterItem[]> {
  try {
    const res = await apiFetch(`${API_BASE}/competition-rosters/pending`);
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function registerCompetitionRosterApi(payload: {
  competitionId: string;
  teamId: string;
  jerseyNumber?: number;
  schoolLevel?: SchoolLevel;
  supportingDocUrl?: string;
  notes?: string;
}): Promise<{ success: boolean; data?: CompetitionRosterItem; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/competition-rosters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

export async function verifyCompetitionRosterApi(
  id: string,
  status: "PENDING" | "APPROVED" | "REJECTED",
  notes?: string
): Promise<{ success: boolean; data?: CompetitionRosterItem; message?: string }> {
  try {
    const res = await apiFetch(`${API_BASE}/competition-rosters/${id}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, notes }),
    });
    return await res.json();
  } catch {
    return { success: false, message: "Server API tidak dapat dihubungi" };
  }
}

