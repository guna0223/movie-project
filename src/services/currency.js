const RATE_CACHE_KEY = "cinehub_usd_inr_rate";
const RATE_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const DEFAULT_FALLBACK_RATE = Number(import.meta.env.VITE_USD_TO_INR_RATE) || 84.5;
const EXCHANGE_API_URL = "https://open.er-api.com/v6/latest/USD";

let memoryRate = null;

const readCachedRate = () => {
  if (memoryRate && Date.now() - memoryRate.timestamp < RATE_CACHE_TTL_MS) {
    return memoryRate;
  }
  try {
    const raw = localStorage.getItem(RATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.rate === "number" &&
      parsed.rate > 0 &&
      Date.now() - parsed.timestamp < RATE_CACHE_TTL_MS
    ) {
      memoryRate = parsed;
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

const writeCachedRate = (entry) => {
  memoryRate = entry;
  try {
    localStorage.setItem(RATE_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // ignore storage errors
  }
};

export const fetchUsdToInrRate = async (forceRefresh = false) => {
  if (!forceRefresh) {
    const cached = readCachedRate();
    if (cached) return cached;
  }

  try {
    const res = await fetch(EXCHANGE_API_URL);
    if (!res.ok) throw new Error(`FX API returned ${res.status}`);
    const data = await res.json();
    const rate = Number(data?.rates?.INR);
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error("Invalid INR rate in response");
    }
    const entry = {
      rate,
      source: "live",
      timestamp: Date.now(),
      updatedAt: data?.time_last_update_utc || new Date().toISOString(),
    };
    writeCachedRate(entry);
    return entry;
  } catch {
    const cached = readCachedRate();
    if (cached) return cached;
    return {
      rate: DEFAULT_FALLBACK_RATE,
      source: "fallback",
      timestamp: Date.now(),
      updatedAt: null,
    };
  }
};

export const getFallbackRate = () => DEFAULT_FALLBACK_RATE;

export const convertUsdToInr = (usdAmount, rate = DEFAULT_FALLBACK_RATE) => {
  if (usdAmount === null || usdAmount === undefined || Number.isNaN(Number(usdAmount))) {
    return 0;
  }
  return Number(usdAmount) * Number(rate);
};

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const indianNumberFormatter = new Intl.NumberFormat("en-IN");

export const formatINR = (inrAmount, { decimals = false } = {}) => {
  if (inrAmount === null || inrAmount === undefined || Number.isNaN(Number(inrAmount))) {
    return "₹0";
  }
  return decimals
    ? inrDecimalFormatter.format(Number(inrAmount))
    : inrFormatter.format(Math.round(Number(inrAmount)));
};

export const formatINRCompact = (inrAmount) => {
  const num = Number(inrAmount);
  if (!Number.isFinite(num) || num === 0) return "N/A";
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(num);

  if (abs >= 10_000_000) {
    const crores = abs / 10_000_000;
    const formatted =
      crores >= 100
        ? indianNumberFormatter.format(Math.round(crores))
        : crores.toFixed(crores >= 10 ? 1 : 2);
    return `${sign}₹${formatted} Cr`;
  }
  if (abs >= 100_000) {
    const lakhs = abs / 100_000;
    return `${sign}₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2)} L`;
  }
  return `${sign}${inrFormatter.format(Math.round(abs))}`;
};

export const formatUsdAsInr = (usdAmount, rate = DEFAULT_FALLBACK_RATE, { compact = false } = {}) => {
  const num = Number(usdAmount);
  if (!Number.isFinite(num) || num === 0) return "N/A";
  const inr = convertUsdToInr(num, rate);
  return compact ? formatINRCompact(inr) : formatINR(inr);
};
