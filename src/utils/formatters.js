import { formatINR, formatINRCompact, formatUsdAsInr, convertUsdToInr } from "../services/currency";

export const APP_LOCALE = "en-IN";
export const APP_TIMEZONE = "Asia/Kolkata";
export const APP_COUNTRY = "India";
export const APP_COUNTRY_CODE = "IN";
export const APP_PHONE_CODE = "+91";

const IMAGE_BASE = import.meta.env.VITE_TMDB_IMAGE_BASE_URL || "https://image.tmdb.org/t/p";

const makePlaceholder = (label, width = 500, height = 750) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="#172554"/>
    <circle cx="${width / 2}" cy="${height / 2 - 24}" r="${Math.min(width, height) * 0.11}" fill="none" stroke="#FAF9F6" stroke-opacity="0.32" stroke-width="3"/>
    <path d="M${width / 2 - 14} ${height / 2 - 38} L${width / 2 + 18} ${height / 2 - 24} L${width / 2 - 14} ${height / 2 - 10} Z" fill="#F59E0B"/>
    <text x="50%" y="${height / 2 + 52}" fill="#FAF9F6" font-family="system-ui, -apple-system, sans-serif" font-size="${Math.max(14, Math.round(width * 0.048))}" font-weight="600" text-anchor="middle">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

export const POSTER_FALLBACK = makePlaceholder("No Poster", 500, 750);
export const BACKDROP_FALLBACK = makePlaceholder("No Preview", 1280, 720);
export const PROFILE_FALLBACK = makePlaceholder("No Photo", 300, 450);
export const STILL_FALLBACK = makePlaceholder("Episode", 640, 360);

export const getPosterUrl = (path, size = "w500") =>
  path ? `${IMAGE_BASE}/${size}${path}` : POSTER_FALLBACK;

export const getBackdropUrl = (path, size = "w1280") =>
  path ? `${IMAGE_BASE}/${size}${path}` : BACKDROP_FALLBACK;

export const getProfileUrl = (path, size = "w300") =>
  path ? `${IMAGE_BASE}/${size}${path}` : PROFILE_FALLBACK;

export const getLogoUrl = (path, size = "w200") =>
  path ? `${IMAGE_BASE}/${size}${path}` : "";

export const getStillUrl = (path, size = "w500") =>
  path ? `${IMAGE_BASE}/${size}${path}` : STILL_FALLBACK;

export const formatRuntime = (minutes) => {
  if (!minutes || minutes <= 0) return "N/A";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
};

// Indian Rupee currency formatters (conversions happen without mutating source API data)
export { formatINR, formatINRCompact, formatUsdAsInr, convertUsdToInr };

export const formatCurrency = (amount, rate) =>
  rate ? formatUsdAsInr(amount, rate, { compact: true }) : formatINR(amount);

const indianNumberFormatter = new Intl.NumberFormat(APP_LOCALE);

export const formatNumber = (num) => {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return "0";
  return indianNumberFormatter.format(Math.round(Number(num)));
};

export const formatCompactNumber = (num) => {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return "0";
  const val = Number(num);
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";

  if (abs >= 10_000_000) return `${sign}${(abs / 10_000_000).toFixed(abs >= 100_000_000 ? 1 : 2)} Cr`;
  if (abs >= 100_000) return `${sign}${(abs / 100_000).toFixed(abs >= 1_000_000 ? 1 : 2)} L`;
  return `${sign}${indianNumberFormatter.format(Math.round(abs))}`;
};

// Indian date format: DD/MM/YYYY in Asia/Kolkata timezone
export const formatDate = (dateStr, options) => {
  if (!dateStr) return "TBA";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat(
    APP_LOCALE,
    options || {
      timeZone: APP_TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  ).format(date);
};

export const formatDateTimeIST = (dateStr) => {
  if (!dateStr) return "N/A";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return String(dateStr);
  return new Intl.DateTimeFormat(APP_LOCALE, {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
};

export const getYear = (dateStr) => (dateStr ? String(dateStr).slice(0, 4) : "N/A");

export const getAge = (birthday, deathday) => {
  if (!birthday) return null;
  const start = new Date(birthday);
  const end = deathday ? new Date(deathday) : new Date();
  let age = end.getFullYear() - start.getFullYear();
  const m = end.getMonth() - start.getMonth();
  if (m < 0 || (m === 0 && end.getDate() < start.getDate())) age -= 1;
  return age;
};

export const getRatingColor = (rating) => {
  if (!rating || rating <= 0) return "#94A3B8";
  if (rating >= 7.5) return "#15803D"; // Emerald Green
  if (rating >= 6) return "#F59E0B";   // Saffron
  if (rating >= 4.5) return "#0F766E"; // Peacock Blue
  return "#881337";                    // Burgundy
};

export const getRatingLabel = (rating) => {
  if (!rating || rating <= 0) return "NR";
  return rating.toFixed(1);
};

export const getRatingPercent = (rating) => {
  if (!rating || rating <= 0) return 0;
  return Math.round(rating * 10);
};

const languageDisplay =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames([APP_LOCALE], { type: "language" })
    : null;

export const getLanguageName = (code) => {
  if (!code) return "Unknown";
  try {
    return languageDisplay?.of(code) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
};

export const getMediaType = (item, fallback = "movie") => {
  if (!item) return fallback;
  if (item.media_type === "tv" || item.media_type === "movie" || item.media_type === "person") {
    return item.media_type;
  }
  if (item.first_air_date !== undefined && item.release_date === undefined) return "tv";
  if (item.name && !item.title && item.profile_path !== undefined) return "person";
  if (item.name && !item.title) return "tv";
  return fallback;
};

export const getItemTitle = (item) => item?.title || item?.name || "Untitled";

export const getItemDate = (item) => item?.release_date || item?.first_air_date || "";

export const getItemRoute = (item, fallbackType = "movie") => {
  const type = getMediaType(item, fallbackType);
  if (type === "person") return `/person/${item.id}`;
  return type === "tv" ? `/tv/${item.id}` : `/movie/${item.id}`;
};

export const SUPPORTED_REGIONS = [
  { code: "IN", name: "India" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "SG", name: "Singapore" },
  { code: "AE", name: "UAE" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "JP", name: "Japan" },
  { code: "KR", name: "South Korea" },
];

export const LANGUAGE_OPTIONS = [
  { code: "", label: "All Languages" },
  { code: "ta", label: "Tamil (Kollywood)" },
  { code: "ta|hi|te|ml|kn|bn|mr|pa", label: "All Indian Cinema" },
  { code: "hi", label: "Hindi (Bollywood)" },
  { code: "te", label: "Telugu (Tollywood)" },
  { code: "ml", label: "Malayalam (Mollywood)" },
  { code: "kn", label: "Kannada (Sandalwood)" },
  { code: "bn", label: "Bengali" },
  { code: "mr", label: "Marathi" },
  { code: "pa", label: "Punjabi" },
  { code: "en", label: "English (Hollywood)" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
];
