import { sanitizeSearchQuery } from "./piiGuard";

const FULLWIDTH_PAREN_RE = /（[^）]*）/g;
const ASCII_PAREN_RE = /\([^)]*\)/g;
const JP_POSTAL_RE = /\b\d{3}-\d{4}\b/g;
const US_ZIP_RE = /\b\d{5}\b/g;

function cleanFacilityName(raw: string): string {
  return raw
    .replace(FULLWIDTH_PAREN_RE, " ")
    .replace(ASCII_PAREN_RE, " ")
    .replace(/近隣小学校/g, "指定避難所")
    .replace(/応急給水拠点目安/g, "給水拠点")
    .replace(/目安\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanAreaLabel(raw?: string): string {
  if (!raw) return "";
  const withoutParens = raw
    .replace(FULLWIDTH_PAREN_RE, " ")
    .replace(ASCII_PAREN_RE, " ")
    .replace(/周辺/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!withoutParens) return "";

  const withoutPostals = withoutParens
    .replace(JP_POSTAL_RE, " ")
    .replace(US_ZIP_RE, " ")
    .replace(/\s*,\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return withoutPostals || "";
}

/**
 * Builds a zero-API-key Google Maps search URL for a public disaster facility
 * (evacuation shelter or emergency water station) using only coarse municipal
 * context and sanitized facility names (strictly Zero-PII).
 */
export function buildGoogleMapsSearchUrl(
  facilityName: string,
  areaLabel?: string,
): string | null {
  if (typeof facilityName !== "string") return null;

  const cleanedFacility = cleanFacilityName(facilityName);
  if (!cleanedFacility) return null;

  const cleanedArea = cleanAreaLabel(areaLabel);
  const shouldAppendArea =
    Boolean(cleanedArea) &&
    !cleanedFacility.toLowerCase().includes(cleanedArea.toLowerCase());

  const combined = [cleanedFacility, shouldAppendArea ? cleanedArea : ""]
    .filter(Boolean)
    .join(" ");
  const safeQuery = sanitizeSearchQuery(combined, 160);
  if (!safeQuery) return null;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(safeQuery)}`;
}
