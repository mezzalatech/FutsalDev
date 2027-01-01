import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { authRoutes } from "./routes/auth";
import { academyRoutes } from "./routes/academies";
import { competitionRoutes } from "./routes/competitions";
import { matchRoutes } from "./routes/matches";
import { playerRoutes } from "./routes/players";
import { standingRoutes } from "./routes/standings";
import { articleRoutes } from "./routes/articles";
import { uploadRoutes } from "./routes/uploads";
import { disciplinaryRoutes } from "./routes/disciplinary";
import { officerRoutes } from "./routes/officers";
import { ageCategoryRoutes } from "./routes/age-categories";
import { coachLicenseRoutes } from "./routes/coach-licenses";
import { officialRoutes } from "./routes/officials";
import { venueRoutes } from "./routes/venues";
import { proxyRoutes } from "./routes/proxy";
import { organizerRoutes } from "./routes/organizers";
import { competitionMemberRoutes } from "./routes/competition-members";
import { userRoutes } from "./routes/users";
import { transferRoutes } from "./routes/transfers";
import { competitionRosterRoutes } from "./routes/competition-rosters";
import { getUploadsDir } from "./middleware/auth";
import { basename, join } from "path";

const app = new Elysia()
  .use(cors())
  .use(
    swagger({
      documentation: {
        info: {
          title: "AAFI Futsal Platform API",
          version: "1.0.0",
          description: "API Backend Manajemen Liga, Turnamen, dan Akademi Futsal (ElysiaJS + Bun + Drizzle ORM)",
        },
        tags: [
          { name: "Auth", description: "Autentikasi dan sesi akun" },
          { name: "Academies", description: "Pendaftaran dan data akademi futsal" },
          { name: "Competitions", description: "Manajemen liga dan turnamen" },
          { name: "Matches", description: "Jadwal, live scoring, dan pencatatan event pertandingan" },
          { name: "Players", description: "Data pemain dan verifikasi dokumen usia" },
          { name: "Standings", description: "Klasemen grup dan klasemen umum" },
          { name: "Articles", description: "CMS Berita, edukasi, dan pengumuman asosiasi" },
          { name: "Uploads", description: "Upload berkas dokumen identitas atlet" },
          { name: "Disciplinary", description: "Rekap kartu dan sanksi larangan bertanding" },
          { name: "Officers", description: "Manajemen penugasan wasit dan match commissioner" },
          { name: "AgeCategories", description: "Master data dan tabel kategori usia dinamis" },
          { name: "CoachLicenses", description: "Master data dan regulasi lisensi kepelatihan futsal" },
          { name: "Officials", description: "Manajemen official tim (Manajer, Pelatih, Medis, Kitman)" },
          { name: "Venues", description: "Database venue lapangan, koordinat GPS, dan dimensi ukuran" },
          { name: "Organizers", description: "Manajemen Event Organizer (EO) & Penyelenggara Turnamen" },
          { name: "CompetitionMembers", description: "Delegasi Hak Akses & Panitia Turnamen" },
          { name: "Users", description: "Manajemen akun pengguna dan RBAC (Superadmin)" },
          { name: "Transfers", description: "Pengajuan dan persetujuan mutasi atlet antar akademi" },
          { name: "CompetitionRosters", description: "Pendaftaran pemain per turnamen (sekolah/klub & riwayat SD-SMP-SMA)" },
        ],
      },
    })
  )
  .get("/", () => ({
    name: "AAFI Futsal API Engine",
    status: "running",
    version: "1.0.0",
    docs: "/swagger",
  }))
  .get("/uploads/*", ({ params }) => {
    const safeName = basename(params["*"]);
    const filePath = join(getUploadsDir(), safeName);
    return Bun.file(filePath);
  })
  .use(authRoutes)
  .use(academyRoutes)
  .use(competitionRoutes)
  .use(matchRoutes)
  .use(playerRoutes)
  .use(standingRoutes)
  .use(articleRoutes)
  .use(uploadRoutes)
  .use(proxyRoutes)
  .use(disciplinaryRoutes)
  .use(officerRoutes)
  .use(ageCategoryRoutes)
  .use(coachLicenseRoutes)
  .use(officialRoutes)
  .use(venueRoutes)
  .use(organizerRoutes)
  .use(competitionMemberRoutes)
  .use(userRoutes)
  .use(transferRoutes)
  .use(competitionRosterRoutes);

// shortcut: Vercel serverless uses ephemeral /tmp SQLite; attach Neon/Turso or Render Persistent Disk for durable production writes.
if (process.env.VERCEL) {
  const { seed } = await import("./db/seed");
  await seed(true);
} else {
  app.listen({
    port: Number(process.env.PORT || process.env.API_PORT || 3001),
    hostname: "0.0.0.0",
  });
  console.log(`🦊 Elysia Futsal API server is running at http://${app.server?.hostname}:${app.server?.port}`);
  console.log(`📚 Swagger documentation available at http://${app.server?.hostname}:${app.server?.port}/swagger`);
}

export default app;
export type App = typeof app;
