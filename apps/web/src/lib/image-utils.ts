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
    trimmed.startsWith("http://localhost:3001/uploads/") || 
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

  // 3. For Google Drive, Instagram CDN, Facebook CDN, Dropbox, or Kalbe: route through local proxy to eliminate all CORS & NotSameOrigin blocks
  if (
    trimmed.includes("drive.google.com") ||
    trimmed.includes("googleusercontent.com") ||
    trimmed.includes("fbcdn.net") ||
    trimmed.includes("instagram.com") ||
    trimmed.includes("dropbox.com") ||
    trimmed.includes("kalbestore.com")
  ) {
    return `http://localhost:3001/api/proxy/image?url=${encodeURIComponent(trimmed)}`;
  }

  return trimmed;
}

export async function uploadLogoFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("http://localhost:3001/api/uploads/logo", {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (data?.success && data?.fileUrl) {
    return data.fileUrl;
  }
  throw new Error(data?.message || "Gagal mengunggah berkas gambar");
}
