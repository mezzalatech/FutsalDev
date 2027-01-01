import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { existsSync, mkdirSync } from "fs";
import { basename, join } from "path";
import { getJwtSecret, getPublicApiOrigin, getUploadsDir, requireRole } from "../middleware/auth";

function getCacheDir(): string {
  const dir = join(getUploadsDir(), "cache");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

// Fallback transparent SVG placeholder in case remote image fails
const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#0f172a"/><circle cx="50" cy="50" r="28" fill="#1e293b"/><path d="M50 32v36M32 50h36" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/></svg>`;

function extractDriveId(url: string): string | null {
  const match1 = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (match1 && match1[1]) return match1[1];
  const match2 = url.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?.*id=([a-zA-Z0-9_-]+)/i);
  if (match2 && match2[1]) return match2[1];
  const match3 = url.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i);
  if (match3 && match3[1]) return match3[1];
  return null;
}

export const proxyRoutes = new Elysia({ prefix: "/api/proxy" })
  .use(jwt({ name: "jwt", secret: getJwtSecret() }))
  .get(
    "/image",
    async ({ query, set }) => {
      const rawUrl = query.url;
      if (!rawUrl) {
        set.headers["content-type"] = "image/svg+xml";
        set.headers["access-control-allow-origin"] = "*";
        return FALLBACK_SVG;
      }

      const decodedUrl = decodeURIComponent(rawUrl).trim();

      // If it's already a local upload URL, serve safely with basename to prevent path traversal
      let uploadFileName: string | null = null;
      try {
        const parsed = new URL(decodedUrl);
        if (parsed.pathname.startsWith("/uploads/")) {
          uploadFileName = basename(parsed.pathname.slice("/uploads/".length));
        }
      } catch {
        if (decodedUrl.startsWith("/uploads/")) {
          uploadFileName = basename(decodedUrl.slice("/uploads/".length));
        }
      }
      if (uploadFileName) {
        const filePath = join(getUploadsDir(), uploadFileName);
        if (existsSync(filePath)) {
          set.headers["access-control-allow-origin"] = "*";
          set.headers["cross-origin-resource-policy"] = "cross-origin";
          return Bun.file(filePath);
        }
      }

      // Generate a cache filename from the URL
      const CACHE_DIR = getCacheDir();
      const hash = Buffer.from(decodedUrl).toString("base64url").substring(0, 48);
      const cachePath = join(CACHE_DIR, `cached-${hash}.bin`);
      const metaPath = join(CACHE_DIR, `cached-${hash}.meta`);

      if (existsSync(cachePath) && existsSync(metaPath)) {
        try {
          const contentType = await Bun.file(metaPath).text();
          set.headers["content-type"] = contentType || "image/png";
          set.headers["access-control-allow-origin"] = "*";
          set.headers["cross-origin-resource-policy"] = "cross-origin";
          set.headers["cache-control"] = "public, max-age=86400";
          return Bun.file(cachePath);
        } catch {
          // fall through to re-fetch
        }
      }

      // Check if it's Google Drive
      const driveId = extractDriveId(decodedUrl);
      const candidateUrls: string[] = [];
      if (driveId) {
        candidateUrls.push(`https://lh3.googleusercontent.com/d/${driveId}`);
        candidateUrls.push(`https://drive.google.com/thumbnail?id=${driveId}&sz=w1000`);
        candidateUrls.push(`https://drive.google.com/uc?export=view&id=${driveId}`);
      } else {
        candidateUrls.push(decodedUrl);
      }

      for (const targetUrl of candidateUrls) {
        try {
          const response = await fetch(targetUrl, {
            headers: {
              "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
              "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
              "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
              "Referer": "https://www.google.com/",
            },
            redirect: "follow",
          });

          if (response.ok) {
            const contentType = response.headers.get("content-type") || "image/png";
            // Ignore HTML error pages from drive
            if (contentType.includes("text/html") && driveId) {
              continue;
            }

            const arrayBuffer = await response.arrayBuffer();
            if (arrayBuffer.byteLength > 100) {
              await Bun.write(cachePath, arrayBuffer);
              await Bun.write(metaPath, contentType);

              set.headers["content-type"] = contentType;
              set.headers["access-control-allow-origin"] = "*";
              set.headers["cross-origin-resource-policy"] = "cross-origin";
              set.headers["cache-control"] = "public, max-age=86400";
              return new Response(arrayBuffer, {
                headers: {
                  "Content-Type": contentType,
                  "Access-Control-Allow-Origin": "*",
                  "Cross-Origin-Resource-Policy": "cross-origin",
                },
              });
            }
          }
        } catch {
          // try next candidate URL
        }
      }

      // Safe fallback if all candidates failed
      set.headers["content-type"] = "image/svg+xml";
      set.headers["access-control-allow-origin"] = "*";
      set.headers["cross-origin-resource-policy"] = "cross-origin";
      return FALLBACK_SVG;
    },
    {
      query: t.Object({
        url: t.String(),
      }),
    }
  )
  .post(
    "/import-url",
    async ({ body, headers, jwt, request, set }) => {
      const auth = await requireRole(headers, jwt, set, ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN"]);
      if ("error" in auth) return auth.error;

      const { url } = body;
      if (!url) {
        set.status = 400;
        return { success: false, message: "URL gambar wajib diisi" };
      }

      const driveId = extractDriveId(url);
      const candidateUrls: string[] = [];
      if (driveId) {
        candidateUrls.push(`https://lh3.googleusercontent.com/d/${driveId}`);
        candidateUrls.push(`https://drive.google.com/thumbnail?id=${driveId}&sz=w1000`);
        candidateUrls.push(`https://drive.google.com/uc?export=view&id=${driveId}`);
      } else {
        candidateUrls.push(url);
      }

      const uploadDir = getUploadsDir();
      if (!existsSync(uploadDir)) {
        mkdirSync(uploadDir, { recursive: true });
      }

      for (const targetUrl of candidateUrls) {
        try {
          const response = await fetch(targetUrl, {
            headers: {
              "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
              "Accept": "image/*",
              "Referer": "https://www.google.com/",
            },
            redirect: "follow",
          });

          if (response.ok) {
            const contentType = response.headers.get("content-type") || "image/png";
            if (contentType.includes("text/html") && driveId) continue;

            const ext = contentType.includes("svg") ? "svg" : contentType.includes("webp") ? "webp" : contentType.includes("jpeg") || contentType.includes("jpg") ? "jpg" : "png";
            const fileName = `imported-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
            const filePath = join(uploadDir, fileName);

            const buffer = await response.arrayBuffer();
            if (buffer.byteLength > 100) {
              await Bun.write(filePath, buffer);
              return {
                success: true,
                fileUrl: `${getPublicApiOrigin(request)}/uploads/${fileName}`,
                fileName,
              };
            }
          }
        } catch {
          // continue
        }
      }

      return {
        success: false,
        message: "Tidak dapat mengunduh gambar dari URL tersebut. Silakan gunakan tombol '📁 Upload Gambar dari PC'.",
      };
    },
    {
      body: t.Object({
        url: t.String(),
      }),
    }
  );
