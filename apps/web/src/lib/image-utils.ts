import { API_BASE, API_ORIGIN, apiFetch } from "./api";

/**
 * Utilities for resolving direct image URLs (e.g. Google Drive, Dropbox)
 * and direct file uploading for logos & banners.
 */

export function resolveDirectImageUrl(url: string | undefined | null): string {
  if (!url || typeof url !== "string") return "";
  let trimmed = url.trim();
  if (!trimmed) return "";

  // 1. If it's a local uploaded file or local static asset, return directly
  if (
    trimmed.startsWith(`${API_ORIGIN}/uploads/`) ||
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/ffilogo") ||
    trimmed.startsWith("/aafilogo")
  ) {
    return trimmed;
  }

  // 2. If it's already proxied, return as is
  if (trimmed.includes("/api/proxy/image?url=")) {
    return trimmed;
  }

  // 3. For Google Drive, Instagram CDN, Facebook CDN, Dropbox, or Kalbe: route through API proxy to eliminate CORS & NotSameOrigin blocks
  if (
    trimmed.includes("drive.google.com") ||
    trimmed.includes("googleusercontent.com") ||
    trimmed.includes("fbcdn.net") ||
    trimmed.includes("instagram.com") ||
    trimmed.includes("dropbox.com") ||
    trimmed.includes("kalbestore.com")
  ) {
    return `${API_BASE}/proxy/image?url=${encodeURIComponent(trimmed)}`;
  }

  return trimmed;
}

export async function uploadLogoFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiFetch(`${API_BASE}/uploads/logo`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (data?.success && data?.fileUrl) {
    return data.fileUrl;
  }
  throw new Error(data?.message || "Gagal mengunggah berkas gambar");
}

export interface CompressedWebpResult {
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
}

/**
 * Compress any image file in the browser into a small WebP data URL (<= maxSize px, ~20-40 KB)
 * so photos and logos stay lightweight inside Turso/SQLite without external object storage.
 */
export async function compressImageToWebp(
  file: File,
  maxSize = 400,
  initialQuality = 0.72,
  maxBytes = 90_000
): Promise<CompressedWebpResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Berkas harus berupa gambar (JPG, PNG, WebP).");
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung kompresi Canvas.");

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  let quality = initialQuality;
  let dataUrl = canvas.toDataURL("image/webp", quality);
  if (!dataUrl.startsWith("data:image/webp;base64,")) {
    throw new Error("Browser Anda belum mendukung ekspor WebP. Gunakan tautan foto Google Drive (https://).");
  }

  let approxBytes = Math.ceil(((dataUrl.length - "data:image/webp;base64,".length) * 3) / 4);
  while (approxBytes > maxBytes && quality > 0.35) {
    quality = Math.max(0.35, Number((quality - 0.1).toFixed(2)));
    dataUrl = canvas.toDataURL("image/webp", quality);
    approxBytes = Math.ceil(((dataUrl.length - "data:image/webp;base64,".length) * 3) / 4);
  }

  if (approxBytes > maxBytes) {
    throw new Error("Ukuran foto setelah kompresi masih terlalu besar. Pilih gambar lain atau gunakan tautan Google Drive.");
  }

  return {
    dataUrl,
    sizeKB: Math.max(1, Math.round(approxBytes / 1024)),
    width,
    height,
  };
}
