import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { existsSync, mkdirSync } from "fs";
import { join } from "path";
import { getJwtSecret, getPublicApiOrigin, getUploadsDir, requireRole } from "../middleware/auth";

export const uploadRoutes = new Elysia({ prefix: "/api/uploads" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .post(
    "/logo",
    async ({ body, headers, jwt, request, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const uploadDir = getUploadsDir();
        if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });

        const file = body.file as unknown as File;
        if (!file) {
          set.status = 400;
          return { success: false, message: "File logo tidak ditemukan" };
        }

        const ext = (file.name.split(".").pop() || "png").replace(/[^a-zA-Z0-9]/g, "");
        const fileName = `logo-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = join(uploadDir, fileName);

        const arrayBuffer = await file.arrayBuffer();
        await Bun.write(filePath, arrayBuffer);

        return {
          success: true,
          message: "Logo berhasil diunggah",
          fileUrl: `${getPublicApiOrigin(request)}/uploads/${fileName}`,
          fileName: file.name,
        };
      } catch (err) {
        set.status = 500;
        return { success: false, message: "Gagal memproses upload logo" };
      }
    },
    {
      body: t.Object({
        file: t.Any(),
      }),
    }
  )
  .post(
    "/document",
    async ({ body, headers, jwt, request, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      try {
        const uploadDir = getUploadsDir();
        if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });

        const file = body.file as unknown as File;
        if (!file) {
          set.status = 400;
          return { success: false, message: "File tidak ditemukan" };
        }

        const ext = (file.name.split(".").pop() || "pdf").replace(/[^a-zA-Z0-9]/g, "");
        const fileName = `doc-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = join(uploadDir, fileName);

        const arrayBuffer = await file.arrayBuffer();
        await Bun.write(filePath, arrayBuffer);

        return {
          success: true,
          message: "Dokumen berhasil diunggah",
          fileUrl: `${getPublicApiOrigin(request)}/uploads/${fileName}`,
          fileName: file.name,
          fileSize: file.size,
        };
      } catch (err) {
        set.status = 500;
        return { success: false, message: "Gagal memproses upload file" };
      }
    },
    {
      body: t.Object({
        file: t.Any(),
      }),
    }
  );

