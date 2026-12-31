export type PiiReason =
  | "none"
  | "street_number"
  | "unit_or_building"
  | "phone_or_email"
  | "truncated";

export interface SanitizedAreaInput {
  sanitized: string;
  piiDetected: boolean;
  reason: PiiReason;
  isPostalCode: boolean;
  countryHint: "JP" | "US" | "GLOBAL";
}

const MAX_AREA_LENGTH = 64;

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)\d{3,4}[\s-]?\d{4}/g;

const JP_POSTAL_RE = /\b(\d{3})-?(\d{4})\b/;
const US_ZIP_RE = /\b(\d{5})(?:-\d{4})?\b/;

// JP street/lot/room patterns (keep postal codes intact by matching explicitly after/without postal pattern)
const JP_CHOME_BLOCK_RE =
  /\d{1,3}\s*(?:丁目|番地|番|号室|号)(?:\s*\d{1,4}\s*(?:番地|番|号室|号))*/g;
const JP_BUILDING_RE =
  /(?:マンション|アパート|ハイツ|コーポ|メゾン|レジデンス|ビル|荘)\s*[A-Za-z0-9\-一-龠ぁ-んァ-ヶ]*/g;
const JP_HYPHEN_LOT_RE = /(?<!\d)\d{1,4}-\d{1,4}(?:-\d{1,4})+(?!\d)/g;
const JP_ROOM_NUM_RE = /(?<![\d-])\d{3,4}\s*号室?/g;

// US/EN street & unit patterns
const US_APT_UNIT_RE =
  /\b(?:apt|apartment|unit|suite|ste|floor|fl|rm|room|bldg|building)\.?\s*#?\s*[A-Za-z0-9-]+/gi;
const HASH_UNIT_RE = /#\s*[A-Za-z0-9-]+/g;
const US_STREET_RE =
  /\b\d{1,6}\s+(?:[A-Za-z0-9.'-]+\s+){0,3}(?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|ct|court|pl|place|pkwy|parkway|ter|terrace|cir|circle|loop|hwy|highway)\.?\b/gi;
const TRAILING_NUM_PAIR_RE = /(?<!\d)\d{1,4}-\d{1,4}(?!\d)/g;

/**
 * Strips street-level numbers, unit/apartment identifiers, phone numbers, and
 * emails before any area lookup leaves the browser or reaches external APIs.
 * Preserves JP postal codes (182-0026) and US 5-digit ZIP codes (98109).
 */
export function sanitizeAreaInput(raw: string): SanitizedAreaInput {
  if (typeof raw !== "string") {
    return {
      sanitized: "",
      piiDetected: false,
      reason: "none",
      isPostalCode: false,
      countryHint: "GLOBAL",
    };
  }

  let working = raw
    .normalize("NFKC")
    .replace(/[−–—―]/g, "-")
    .replace(/(?<=\d)ー|ー(?=\d)/g, "-")
    .replace(/〒\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!working) {
    return {
      sanitized: "",
      piiDetected: false,
      reason: "none",
      isPostalCode: false,
      countryHint: "GLOBAL",
    };
  }

  let piiDetected = false;
  let reason: PiiReason = "none";

  // Strip emails & phone numbers FIRST so 090-1234-5678 is never misread as a JP postal code
  if (EMAIL_RE.test(working)) {
    EMAIL_RE.lastIndex = 0;
    working = working.replace(EMAIL_RE, " ");
    piiDetected = true;
    reason = "phone_or_email";
  }
  if (PHONE_RE.test(working)) {
    PHONE_RE.lastIndex = 0;
    working = working.replace(PHONE_RE, " ");
    piiDetected = true;
    reason = "phone_or_email";
  }

  // Extract valid JP postal code first so lot-stripping regexes never corrupt it
  let extractedPostal = "";
  let countryHint: "JP" | "US" | "GLOBAL" = "GLOBAL";

  const jpPostalMatch = working.match(JP_POSTAL_RE);
  if (jpPostalMatch) {
    extractedPostal = `${jpPostalMatch[1]}-${jpPostalMatch[2]}`;
    countryHint = "JP";
    working = working.replace(jpPostalMatch[0], " ");
  } else if (/[\u3040-\u30ff\u4e00-\u9faf]/.test(working)) {
    countryHint = "JP";
  }

  // Extract valid US 5-digit ZIP (stripping ZIP+4 extension if supplied)
  const usZipMatch = !extractedPostal ? working.match(US_ZIP_RE) : null;
  if (usZipMatch) {
    extractedPostal = usZipMatch[1];
    countryHint = "US";
    if (usZipMatch[0].includes("-")) {
      piiDetected = true;
      reason = "street_number";
    }
    working = working.replace(usZipMatch[0], " ");
  }

  // Apartment / building names / room numbers
  for (const re of [JP_BUILDING_RE, JP_ROOM_NUM_RE, US_APT_UNIT_RE, HASH_UNIT_RE]) {
    if (re.test(working)) {
      re.lastIndex = 0;
      working = working.replace(re, " ");
      piiDetected = true;
      if (reason === "none") reason = "unit_or_building";
    }
  }

  // JP chome/ban/go and hyphenated lot numbers, US street addresses
  for (const re of [
    JP_CHOME_BLOCK_RE,
    JP_HYPHEN_LOT_RE,
    US_STREET_RE,
    TRAILING_NUM_PAIR_RE,
  ]) {
    if (re.test(working)) {
      re.lastIndex = 0;
      working = working.replace(re, " ");
      piiDetected = true;
      if (reason === "none") reason = "street_number";
    }
  }

  // Also strip standalone 1-5 digit house numbers left over in mixed street strings
  if (/\b\d{1,5}\b/.test(working)) {
    working = working.replace(/\b\d{1,5}\b/g, " ");
    piiDetected = true;
    if (reason === "none") reason = "street_number";
  }

  // Clean stray punctuation left by stripping
  working = working
    .replace(/[,、;:|/]+/g, " ")
    .replace(/(?:^|\s)[-.]+(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Combine preserved postal code with coarse municipality label if present
  let sanitized = extractedPostal
    ? working
      ? `${extractedPostal} ${working}`
      : extractedPostal
    : working;

  if (sanitized.length > MAX_AREA_LENGTH) {
    sanitized = sanitized.slice(0, MAX_AREA_LENGTH).trim();
    if (!piiDetected) {
      reason = "truncated";
    }
  }

  return {
    sanitized,
    piiDetected,
    reason,
    isPostalCode: Boolean(extractedPostal && !working),
    countryHint,
  };
}

/**
 * Sanitizes LLM-generated web search queries by removing emails, phone numbers,
 * and street-level identifiers while preserving Katakana prolonged marks (ー),
 * standalone numbers such as "1月" or "一次避難所", and up to 200 characters.
 */
export function sanitizeSearchQuery(rawQuery: string, maxLen = 200): string {
  if (typeof rawQuery !== "string") return "";

  let working = rawQuery
    .normalize("NFKC")
    .replace(/[−–—―]/g, "-")
    .replace(/(?<=\d)ー|ー(?=\d)/g, "-")
    .replace(/\s+/g, " ")
    .trim();

  if (!working) return "";

  const patterns = [
    EMAIL_RE,
    PHONE_RE,
    JP_CHOME_BLOCK_RE,
    JP_ROOM_NUM_RE,
    JP_HYPHEN_LOT_RE,
    US_STREET_RE,
    US_APT_UNIT_RE,
    HASH_UNIT_RE,
  ];
  for (const re of patterns) {
    re.lastIndex = 0;
    working = working.replace(re, " ");
  }

  return working
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen)
    .trim();
}

