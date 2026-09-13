/**
 * Utility to convert Google Drive share links, preview links, or file IDs
 * into direct, embeddable high-res CDN URLs for web display.
 */
export function parseGoogleDriveDirectUrl(url: string): { directUrl: string; fileId: string; isDrive: boolean } {
  if (!url || typeof url !== "string") return { directUrl: "", fileId: "", isDrive: false };
  const trimmed = url.trim();

  if (!trimmed.includes("drive.google.com") && !trimmed.includes("docs.google.com") && !trimmed.includes("googleusercontent.com")) {
    return { directUrl: trimmed, fileId: "", isDrive: false };
  }

  // Already converted lh3 format
  if (trimmed.includes("lh3.googleusercontent.com/d/")) {
    const match = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
    return { directUrl: trimmed, fileId: match ? match[1] : "", isDrive: true };
  }

  // Standard Google Drive sharing URL formats:
  // - https://drive.google.com/file/d/FILE_ID/view?usp=sharing
  // - https://drive.google.com/open?id=FILE_ID
  // - https://drive.google.com/uc?id=FILE_ID
  const fileIdMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || 
                      trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
                      trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);

  if (fileIdMatch && fileIdMatch[1]) {
    const fileId = fileIdMatch[1];
    return {
      directUrl: `https://lh3.googleusercontent.com/d/${fileId}=w1000`,
      fileId,
      isDrive: true,
    };
  }

  return { directUrl: trimmed, fileId: "", isDrive: true };
}
