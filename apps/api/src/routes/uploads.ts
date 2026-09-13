import { Elysia, t } from "elysia";
import { existsSync, mkdirSync } from "fs";
import { join } from "path";

const UPLOAD_DIR = join(process.cwd(), "public", "uploads");
if (!existsSync(UPLOAD_DIR)) {
  mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const uploadRoutes = new Elysia({ prefix: "/api/uploads" })
  .post(
    "/logo",
    async ({ body, set }) => {
      try {
        const file = body.file as unknown as File;
        if (!file) {
          set.status = 400;
          return { success: false, message: "File logo tidak ditemukan" };
        }

        const ext = file.name.split(".").pop() || "png";
        const fileName = `logo-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = join(UPLOAD_DIR, fileName);

        const arrayBuffer = await file.arrayBuffer();
        await Bun.write(filePath, arrayBuffer);

        return {
          success: true,
          message: "Logo berhasil diunggah",
          fileUrl: `http://localhost:3001/uploads/${fileName}`,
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
    async ({ body, set }) => {
      try {
        const file = body.file as unknown as File;
        if (!file) {
          set.status = 400;
          return { success: false, message: "File tidak ditemukan" };
        }

        const ext = file.name.split(".").pop() || "pdf";
        const fileName = `doc-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = join(UPLOAD_DIR, fileName);

        const arrayBuffer = await file.arrayBuffer();
        await Bun.write(filePath, arrayBuffer);

        return {
          success: true,
          message: "Dokumen berhasil diunggah",
          fileUrl: `http://localhost:3001/uploads/${fileName}`,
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

