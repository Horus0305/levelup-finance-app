/**
 * Utility functions for formatting and validating YouTube URLs (videos, playlists, mobile links, embeds)
 */

export const DEFAULT_YOUTUBE_EMBED = "https://www.youtube.com/embed/97QoYhUFxsA";

/**
 * Extracts playlist ID from any YouTube URL or raw ID string.
 */
export function extractPlaylistId(url?: string): string | null {
  if (!url || typeof url !== "string") return null;

  let clean = url.trim();

  // If user pasted <iframe>, extract src
  if (clean.includes("<iframe")) {
    const srcMatch = clean.match(/src=["']([^"']+)["']/i);
    if (srcMatch && srcMatch[1]) {
      clean = srcMatch[1].trim();
    }
  }

  // Bare playlist ID (starts with PL, UU, FL, RD, OLAK5uy_, etc. typically 16+ chars)
  if (/^(?:PL|UU|FL|RD|OLAK5uy_)[a-zA-Z0-9_-]{10,}$/.test(clean)) {
    return clean;
  }

  try {
    const normalized = clean.startsWith("http") ? clean : `https://${clean}`;
    const parsed = new URL(normalized);
    const listParam = parsed.searchParams.get("list");
    if (listParam) return listParam;
  } catch {
    // URL parsing failed, fall back to regex
  }

  const match = clean.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

/**
 * Extracts single video ID from any YouTube URL or raw ID string.
 */
export function extractVideoId(url?: string): string | null {
  if (!url || typeof url !== "string") return null;

  let clean = url.trim();

  if (clean.includes("<iframe")) {
    const srcMatch = clean.match(/src=["']([^"']+)["']/i);
    if (srcMatch && srcMatch[1]) {
      clean = srcMatch[1].trim();
    }
  }

  // Bare 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return clean;
  }

  try {
    const normalized = clean.startsWith("http") ? clean : `https://${clean}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");

    if (host === "youtu.be") {
      const part = parsed.pathname.replace(/^\//, "").split("/")[0];
      if (part && part !== "playlist") return part;
    }

    if (parsed.searchParams.get("v")) {
      return parsed.searchParams.get("v");
    }

    if (parsed.pathname.includes("/shorts/")) {
      const part = parsed.pathname.split("/shorts/")[1]?.split("/")[0]?.split("?")[0];
      if (part) return part;
    }

    if (parsed.pathname.includes("/embed/")) {
      const part = parsed.pathname.split("/embed/")[1]?.split("/")[0]?.split("?")[0];
      if (part && part !== "videoseries") return part;
    }
  } catch {
    // URL parsing failed, fall back to regex
  }

  const match = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  return match ? match[1] : null;
}

/**
 * Converts ANY YouTube URL (standard desktop, mobile m.youtube.com, playlist,
 * video in playlist, short link, or embed) into a safe, valid YouTube embed URL.
 *
 * This prevents the infamous "m.youtube.com refused to connect" error when
 * raw mobile or playlist links are placed directly in an <iframe> src.
 */
export function formatYouTubeEmbedUrl(url?: string): string {
  if (!url || typeof url !== "string" || !url.trim()) {
    return DEFAULT_YOUTUBE_EMBED;
  }

  const playlistId = extractPlaylistId(url);
  const videoId = extractVideoId(url);

  // If it has a playlist ID
  if (playlistId) {
    if (videoId) {
      // Plays the playlist starting from this specific video
      return `https://www.youtube.com/embed/${videoId}?list=${playlistId}`;
    }
    // Embed the entire playlist series
    return `https://www.youtube.com/embed/videoseries?list=${playlistId}`;
  }

  // If it's a single video
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}`;
  }

  // Fallback: If it was already an embed URL on another domain or format, return it cleaned
  const trimmed = url.trim();
  if (trimmed.includes("/embed/")) {
    return trimmed.replace("m.youtube.com", "www.youtube.com");
  }

  return DEFAULT_YOUTUBE_EMBED;
}

/**
 * Returns a direct link to open the video/playlist on YouTube (ideal for a "Watch on YouTube" button)
 */
export function getYouTubeWatchUrl(url?: string): string | null {
  if (!url || typeof url !== "string") return null;

  const playlistId = extractPlaylistId(url);
  const videoId = extractVideoId(url);

  if (playlistId) {
    if (videoId) {
      return `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`;
    }
    return `https://www.youtube.com/playlist?list=${playlistId}`;
  }

  if (videoId) {
    return `https://www.youtube.com/watch?v=${videoId}`;
  }

  return null;
}
