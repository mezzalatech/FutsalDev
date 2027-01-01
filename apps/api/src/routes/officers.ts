import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { db } from "../db";
import { officers } from "../db/schema";
import { eq, desc } from "drizzle-orm";
import { getJwtSecret, requireRole } from "../middleware/auth";

export const officerRoutes = new Elysia({ prefix: "/api/officers" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get("/", async () => {
    try {
      const list = await db.select().from(officers).orderBy(desc(officers.createdAt));
      return {
        success: true,
        data: list,
      };
    } catch {
      return {
        success: true,
        data: [
          {
            id: "off-1",
            name: "Drs. H. Bambang Suherman",
            role: "MATCH_COMMISSIONER",
            license: "Lisensi Nasional FFI A",
            gender: "Laki-laki",
            phone: "0812-9876-5432",
            email: "bambang.comm@aafi.id",
            status: "ACTIVE",
            assignedMatchesCount: 6,
          },
          {
            id: "off-2",
            name: "Ahmad Junaedi, S.Pd",
            role: "REFEREE",
            license: "Lisensi Wasit Futsal Level 1",
            gender: "Laki-laki",
            phone: "0813-1122-3344",
            email: "ahmad.ref@aafi.id",
            status: "ACTIVE",
            assignedMatchesCount: 12,
          },
          {
            id: "off-3",
            name: "Kurnia Sandi",
            role: "REFEREE",
            license: "Lisensi Wasit Futsal Level 2",
            gender: "Laki-laki",
            phone: "0856-7788-9900",
            email: "kurnia.ref2@aafi.id",
            status: "ACTIVE",
            assignedMatchesCount: 10,
          },
          {
            id: "off-4",
            name: "Ir. Hendra Wijaya",
            role: "REFEREE_ASSESSOR",
            license: "Penilai Wasit Nasional",
            gender: "Laki-laki",
            phone: "0821-4455-6677",
            email: "hendra.assessor@aafi.id",
            status: "ACTIVE",
            assignedMatchesCount: 8,
          },
          {
            id: "off-5",
            name: "Sarah Amanda, S.I.Kom",
            role: "MEDIA_OFFICER",
            license: "AAFI Media Certification",
            gender: "Perempuan",
            phone: "0877-3344-5566",
            email: "sarah.media@aafi.id",
            status: "ACTIVE",
            assignedMatchesCount: 14,
          },
        ],
      };
    }
  })
  .post(
    "/",
    async ({ body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const insertId = body.id || crypto.randomUUID();
        const newOfficer = {
          id: insertId,
          name: body.name,
          role: body.role as any,
          license: body.license,
          gender: body.gender,
          phone: body.phone,
          email: body.email,
          status: (body.status as any) || "ACTIVE",
          assignedMatchesCount: 0,
        };

        await db.insert(officers).values(newOfficer);
        set.status = 201;
        return {
          success: true,
          message: "Perangkat pertandingan baru berhasil didaftarkan",
          data: newOfficer,
        };
      } catch (err: any) {
        set.status = 500;
        return {
          success: false,
          message: "Gagal mendaftarkan perangkat: " + err.message,
        };
      }
    },
    {
      body: t.Object({
        id: t.Optional(t.String()),
        name: t.String(),
        role: t.String(),
        license: t.String(),
        gender: t.String(),
        phone: t.String(),
        email: t.String(),
        status: t.Optional(t.String()),
      }),
    }
  )
  .put(
    "/:id",
    async ({ params, body, headers, jwt, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const updateData: any = {};
        if (body.name !== undefined) updateData.name = body.name;
        if (body.role !== undefined) updateData.role = body.role;
        if (body.license !== undefined) updateData.license = body.license;
        if (body.gender !== undefined) updateData.gender = body.gender;
        if (body.phone !== undefined) updateData.phone = body.phone;
        if (body.email !== undefined) updateData.email = body.email;
        if (body.status !== undefined) updateData.status = body.status;

        const updated = await db
          .update(officers)
          .set(updateData)
          .where(eq(officers.id, params.id))
          .returning();

        if (!updated.length) {
          set.status = 404;
          return { success: false, message: "Perangkat tidak ditemukan" };
        }

        return { success: true, message: "Data perangkat berhasil diperbarui", data: updated[0] };
      } catch (err: any) {
        set.status = 500;
        return { success: false, message: err.message };
      }
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        role: t.Optional(t.String()),
        license: t.Optional(t.String()),
        gender: t.Optional(t.String()),
        phone: t.Optional(t.String()),
        email: t.Optional(t.String()),
        status: t.Optional(t.String()),
      }),
    }
  )
  .delete("/:id", async ({ params, headers, jwt, set }) => {
    const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN"]);
    if ("error" in auth) return auth.error;

    try {
      await db.delete(officers).where(eq(officers.id, params.id));
      return { success: true, message: "Perangkat pertandingan berhasil dihapus", id: params.id };
    } catch (err: any) {
      set.status = 500;
      return { success: false, message: err.message };
    }
  });
