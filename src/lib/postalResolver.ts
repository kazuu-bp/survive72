export interface PrefectureBousaiPortal {
  title: string;
  titleEn?: string;
  url: string;
  queryHint: string;
}

export interface ResolvedPostalArea {
  postalCode: string;
  country: "JP" | "US";
  prefectureCode?: string;
  prefectureJa?: string;
  municipalityJa?: string;
  cityBaseJa?: string;
  townJa?: string;
  townRootJa?: string;
  prefectureEn?: string;
  municipalityEn?: string;
  townEn?: string;
  estimatedWinterLowC: number;
  prefectureBousai?: PrefectureBousaiPortal;
}

// JMA typical January daily minimum temperatures (°C, rounded) by JIS X 0401 prefecture code.
const JP_PREF_WINTER_LOW_BY_CODE: Record<string, number> = {
  "01": -6, // Hokkaido (Sapporo)
  "02": -4, // Aomori
  "03": -5, // Iwate
  "04": -1, // Miyagi
  "05": -2, // Akita
  "06": -3, // Yamagata
  "07": -2, // Fukushima
  "08": -2, // Ibaraki
  "09": -3, // Tochigi
  "10": -1, // Gunma
  "11": 0, // Saitama
  "12": 2, // Chiba
  "13": 1, // Tokyo
  "14": 2, // Kanagawa
  "15": 0, // Niigata
  "16": 0, // Toyama
  "17": 1, // Ishikawa
  "18": 0, // Fukui
  "19": -3, // Yamanashi
  "20": -4, // Nagano
  "21": 1, // Gifu
  "22": 2, // Shizuoka
  "23": 1, // Aichi
  "24": 2, // Mie
  "25": 1, // Shiga
  "26": 1, // Kyoto
  "27": 2, // Osaka
  "28": 2, // Hyogo
  "29": 0, // Nara
  "30": 2, // Wakayama
  "31": 1, // Tottori
  "32": 2, // Shimane
  "33": 1, // Okayama
  "34": 2, // Hiroshima
  "35": 2, // Yamaguchi
  "36": 2, // Tokushima
  "37": 2, // Kagawa
  "38": 2, // Ehime
  "39": 1, // Kochi
  "40": 3, // Fukuoka
  "41": 2, // Saga
  "42": 4, // Nagasaki
  "43": 1, // Kumamoto
  "44": 2, // Oita
  "45": 3, // Miyazaki
  "46": 5, // Kagoshima
  "47": 15, // Okinawa
};

const JP_PREF_WINTER_LOW_BY_NAME: Record<string, number> = {
  北海道: -6,
  青森県: -4,
  岩手県: -5,
  宮城県: -1,
  秋田県: -2,
  山形県: -3,
  福島県: -2,
  茨城県: -2,
  栃木県: -3,
  群馬県: -1,
  埼玉県: 0,
  千葉県: 2,
  東京都: 1,
  神奈川県: 2,
  新潟県: 0,
  富山県: 0,
  石川県: 1,
  福井県: 0,
  山梨県: -3,
  長野県: -4,
  岐阜県: 1,
  静岡県: 2,
  愛知県: 1,
  三重県: 2,
  滋賀県: 1,
  京都府: 1,
  大阪府: 2,
  兵庫県: 2,
  奈良県: 0,
  和歌山県: 2,
  鳥取県: 1,
  島根県: 2,
  岡山県: 1,
  広島県: 2,
  山口県: 2,
  徳島県: 2,
  香川県: 2,
  愛媛県: 2,
  高知県: 1,
  福岡県: 3,
  佐賀県: 2,
  長崎県: 4,
  熊本県: 1,
  大分県: 2,
  宮崎県: 3,
  鹿児島県: 5,
  沖縄県: 15,
};

const JP_PREFECTURE_BOUSAI_PORTALS: Record<string, PrefectureBousaiPortal> = {
  "01": {
    title: "北海道防災情報",
    titleEn: "Hokkaido Disaster Info",
    url: "https://www.bousai-hokkaido.jp/",
    queryHint: "北海道防災情報",
  },
  "13": {
    title: "東京都防災マップ（東京都総務局総合防災部）",
    titleEn: "Tokyo Metropolitan Disaster Prevention Map",
    url: "https://map.bosai.metro.tokyo.lg.jp/",
    queryHint: "東京都防災マップ",
  },
  "14": {
    title: "神奈川県防災情報ポータル",
    titleEn: "Kanagawa Disaster Info Portal",
    url: "https://www.pref.kanagawa.jp/docs/j8g/bousai/",
    queryHint: "神奈川県 防災ポータル",
  },
  "22": {
    title: "静岡県 防災・緊急情報",
    titleEn: "Shizuoka Prefecture — Emergency Info",
    url: "https://www.pref.shizuoka.jp/bosaikinkyu/index.html",
    queryHint: "静岡県 防災マップ",
  },
  "23": {
    title: "愛知県防災局",
    titleEn: "Aichi Prefecture Disaster Management",
    url: "https://www.pref.aichi.jp/bousai/",
    queryHint: "愛知県 防災マップ",
  },
  "24": {
    title: "防災みえ.jp（三重県）",
    titleEn: "Mie Prefecture Disaster Portal",
    url: "https://www.bosaimie.jp/",
    queryHint: "三重県 防災マップ",
  },
  "27": {
    title: "大阪府防災情報",
    titleEn: "Osaka Prefecture Disaster Info",
    url: "https://www.osaka-bousai.net/",
    queryHint: "大阪府 防災情報",
  },
  "30": {
    title: "和歌山県防災ナビ",
    titleEn: "Wakayama Disaster Navigation",
    url: "https://www.pref.wakayama.lg.jp/prefg/011400/",
    queryHint: "和歌山県 防災マップ",
  },
  "36": {
    title: "安心とくしま（徳島県防災）",
    titleEn: "Tokushima Disaster Info",
    url: "https://anshin.pref.tokushima.jp/",
    queryHint: "徳島県 防災マップ",
  },
  "39": {
    title: "高知県防災マップ",
    titleEn: "Kochi Prefecture Disaster Map",
    url: "https://www.pref.kochi.lg.jp/soshiki/010101/",
    queryHint: "高知県 防災マップ",
  },
  "40": {
    title: "福岡県防災ホームページ",
    titleEn: "Fukuoka Prefecture Disaster Portal",
    url: "https://www.bousai.pref.fukuoka.jp/",
    queryHint: "福岡県 防災マップ",
  },
};

export const JP_PREFECTURE_WINTER_LOW_C: Record<string, number> = {
  ...JP_PREF_WINTER_LOW_BY_CODE,
  ...JP_PREF_WINTER_LOW_BY_NAME,
};

const JP_POSTAL_CODE_RE = /\b(\d{3})-?(\d{4})\b/;
const US_ZIP_CODE_RE = /\b(\d{5})\b/;

const FETCH_TIMEOUT_MS = 2000;
const MAX_CACHE_ENTRIES = 500;
const POSITIVE_TTL_MS = 24 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry {
  value: ResolvedPostalArea | null;
  expiresAt: number;
}

const postalCache = new Map<string, CacheEntry>();

export function resetPostalCacheForTest(): void {
  postalCache.clear();
}

function readCache(key: string): { hit: boolean; value: ResolvedPostalArea | null } {
  const entry = postalCache.get(key);
  if (!entry) return { hit: false, value: null };
  if (Date.now() > entry.expiresAt) {
    postalCache.delete(key);
    return { hit: false, value: null };
  }
  return { hit: true, value: entry.value };
}

function writeCache(key: string, value: ResolvedPostalArea | null): void {
  if (postalCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = postalCache.keys().next().value;
    if (oldestKey !== undefined) {
      postalCache.delete(oldestKey);
    }
  }
  postalCache.set(key, {
    value,
    expiresAt: Date.now() + (value ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS),
  });
}

export function estimateJapanWinterLowC(prefectureOrCode?: string): number {
  if (!prefectureOrCode) return 1;
  const key = prefectureOrCode.trim();
  const padded = /^\d{1,2}$/.test(key) ? key.padStart(2, "0") : key;
  return JP_PREFECTURE_WINTER_LOW_C[padded] ?? 1;
}

export function cleanJapanTownName(raw: string): string {
  if (!raw) return "";
  const cleaned = raw
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, "")
    .trim();
  if (!cleaned || cleaned === "以下に掲載がない場合") {
    return "";
  }
  return cleaned;
}

export function deriveTownRootJa(townJa: string): string {
  const cleaned = cleanJapanTownName(townJa);
  if (!cleaned) return "";

  const trailingMatch = cleaned.match(
    /^(.+?)(?:北町|南町|東町|西町|元町|本町|新町|中町|上町|下町|町|北|南|東|西)$/,
  );
  if (trailingMatch && trailingMatch[1] && trailingMatch[1].length >= 2) {
    return trailingMatch[1];
  }

  const leadingMatch = cleaned.match(/^(?:東|西|南|北|上|下|中|新)(.+)$/);
  if (leadingMatch && leadingMatch[1] && leadingMatch[1].length >= 2) {
    return leadingMatch[1];
  }

  return cleaned;
}

export function extractCityBaseJa(municipalityJa: string): string | undefined {
  const trimmed = municipalityJa.trim();
  const match = trimmed.match(/^(.+市)(.+区)$/);
  return match?.[1];
}

function cleanEnglishSegment(value?: string, stripShi = false): string | undefined {
  if (typeof value !== "string") return undefined;
  let cleaned = value.trim().replace(/\s+/g, " ");
  if (stripShi) {
    cleaned = cleaned.replace(/[-\s]shi$/i, "");
  }
  return cleaned || undefined;
}

function getPrefectureBousaiPortal(prefectureCode?: string): PrefectureBousaiPortal | undefined {
  if (!prefectureCode) return undefined;
  const padded = prefectureCode.trim().padStart(2, "0");
  return JP_PREFECTURE_BOUSAI_PORTALS[padded];
}

function isOfflineOrTestEnv(): boolean {
  return (
    process.env.SURVIVE72_OFFLINE_PRESETS_ONLY === "true" ||
    process.env.VITEST === "true" ||
    process.env.NODE_ENV === "test"
  );
}

interface TtskchPostalResponse {
  addresses?: Array<{
    prefectureCode?: string;
    ja?: {
      prefecture?: string;
      address1?: string;
      address2?: string;
    };
    en?: {
      prefecture?: string;
      address1?: string;
      address2?: string;
    };
  }>;
}

interface ZipCloudResponse {
  status?: number;
  results?: Array<{
    prefcode?: string;
    address1?: string;
    address2?: string;
    address3?: string;
  }> | null;
}

interface ZippopotamResponse {
  places?: Array<{
    "place name"?: string;
    state?: string;
    "state abbreviation"?: string;
  }>;
}

async function resolveJpPrimary(
  formattedPostal: string,
  digits7: string,
  fetchImpl: typeof fetch,
): Promise<ResolvedPostalArea | null> {
  const resp = await fetchImpl(
    `https://jp-postal-code-api.ttskch.com/api/v1/${digits7}.json`,
    {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    },
  );
  if (!resp.ok) return null;
  const json = (await resp.json()) as TtskchPostalResponse;
  const first = json?.addresses?.[0];
  if (!first?.ja?.address1 && !first?.ja?.prefecture) return null;

  const prefectureCode = first.prefectureCode?.trim().padStart(2, "0");
  const prefectureJa = first.ja?.prefecture?.trim() || undefined;
  const municipalityJa = first.ja?.address1?.trim() || undefined;
  const townJa = cleanJapanTownName(first.ja?.address2 ?? "") || undefined;
  const townRootJa = townJa ? deriveTownRootJa(townJa) || undefined : undefined;
  const cityBaseJa = municipalityJa ? extractCityBaseJa(municipalityJa) : undefined;

  return {
    postalCode: formattedPostal,
    country: "JP",
    prefectureCode,
    prefectureJa,
    municipalityJa,
    cityBaseJa,
    townJa,
    townRootJa,
    prefectureEn: cleanEnglishSegment(first.en?.prefecture),
    municipalityEn: cleanEnglishSegment(first.en?.address1, true),
    townEn: cleanEnglishSegment(first.en?.address2),
    estimatedWinterLowC: estimateJapanWinterLowC(prefectureCode || prefectureJa),
    prefectureBousai: getPrefectureBousaiPortal(prefectureCode),
  };
}

async function resolveJpZipCloud(
  formattedPostal: string,
  digits7: string,
  fetchImpl: typeof fetch,
): Promise<ResolvedPostalArea | null> {
  const resp = await fetchImpl(
    `https://zipcloud.ibsnet.co.jp/api/search?zipcode=${digits7}`,
    {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    },
  );
  if (!resp.ok) return null;
  const json = (await resp.json()) as ZipCloudResponse;
  const first = json?.status === 200 ? json?.results?.[0] : undefined;
  if (!first?.address2 && !first?.address1) return null;

  const prefectureCode = first.prefcode?.trim().padStart(2, "0");
  const prefectureJa = first.address1?.trim() || undefined;
  const municipalityJa = first.address2?.trim() || undefined;
  const townJa = cleanJapanTownName(first.address3 ?? "") || undefined;
  const townRootJa = townJa ? deriveTownRootJa(townJa) || undefined : undefined;
  const cityBaseJa = municipalityJa ? extractCityBaseJa(municipalityJa) : undefined;

  return {
    postalCode: formattedPostal,
    country: "JP",
    prefectureCode,
    prefectureJa,
    municipalityJa,
    cityBaseJa,
    townJa,
    townRootJa,
    estimatedWinterLowC: estimateJapanWinterLowC(prefectureCode || prefectureJa),
    prefectureBousai: getPrefectureBousaiPortal(prefectureCode),
  };
}

const US_STATE_WINTER_LOW_C: Record<string, number> = {
  WA: 2,
  OR: 2,
  CA: 9,
  TN: 1,
  MO: -3,
  IL: -7,
  AR: 1,
  KY: -2,
  NY: -2,
  TX: 4,
  FL: 12,
};

export function estimateUsWinterLowC(stateCode?: string): number {
  if (!stateCode) return 2;
  return US_STATE_WINTER_LOW_C[stateCode.trim().toUpperCase()] ?? 2;
}

async function resolveUsZip(
  zip5: string,
  fetchImpl: typeof fetch,
): Promise<ResolvedPostalArea | null> {
  const resp = await fetchImpl(`https://api.zippopotam.us/us/${zip5}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { Accept: "application/json" },
  });
  if (!resp.ok) return null;
  const json = (await resp.json()) as ZippopotamResponse;
  const first = json?.places?.[0];
  const city = first?.["place name"]?.trim();
  const state =
    first?.["state abbreviation"]?.trim() || first?.state?.trim() || undefined;
  if (!city) return null;

  return {
    postalCode: zip5,
    country: "US",
    municipalityEn: city,
    prefectureEn: state,
    estimatedWinterLowC: estimateUsWinterLowC(state),
  };
}

/**
 * Resolves a Japanese 7-digit postal code or US 5-digit ZIP code into coarse
 * prefecture/municipality/town names so municipal disaster searches never rely
 * on raw postal codes. Never throws and never logs postal codes.
 */
export async function resolvePostalCode(
  sanitizedArea: string,
  countryHint: "JP" | "US" | "GLOBAL",
  opts?: { fetchImpl?: typeof fetch; bypassCache?: boolean },
): Promise<ResolvedPostalArea | null> {
  const jpMatch = sanitizedArea.match(JP_POSTAL_CODE_RE);
  const usMatch =
    !jpMatch && countryHint === "US" ? sanitizedArea.match(US_ZIP_CODE_RE) : null;

  if (!jpMatch && !usMatch) {
    return null;
  }

  if (!opts?.fetchImpl && isOfflineOrTestEnv()) {
    return null;
  }

  const fetchImpl = opts?.fetchImpl ?? fetch;
  const cacheKey = jpMatch ? `JP:${jpMatch[1]}${jpMatch[2]}` : `US:${usMatch![1]}`;

  if (!opts?.bypassCache) {
    const cached = readCache(cacheKey);
    if (cached.hit) return cached.value;
  }

  let resolved: ResolvedPostalArea | null = null;
  if (jpMatch) {
    const digits7 = `${jpMatch[1]}${jpMatch[2]}`;
    const formatted = `${jpMatch[1]}-${jpMatch[2]}`;
    try {
      resolved = await resolveJpPrimary(formatted, digits7, fetchImpl);
    } catch {
      resolved = null;
    }
    if (!resolved) {
      try {
        resolved = await resolveJpZipCloud(formatted, digits7, fetchImpl);
      } catch {
        resolved = null;
      }
    }
  } else if (usMatch) {
    try {
      resolved = await resolveUsZip(usMatch[1], fetchImpl);
    } catch {
      resolved = null;
    }
  }

  if (!opts?.bypassCache) {
    writeCache(cacheKey, resolved);
  }
  return resolved;
}
