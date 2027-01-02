#!/usr/bin/env node
/**
 * Regenerate self-contained public-domain vector maps (Japan & US) for the demo video.
 *
 * Usage (requires world-atlas, us-atlas, topojson-client, and d3-geo installed in --deps-dir):
 *   node docs/demo-video/scripts/gen_map_svgs.mjs --deps-dir /tmp/map_deps --out-dir docs/demo-video/assets
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
function getArg(flag, fallback) {
  const idx = argv.indexOf(flag);
  return idx !== -1 && idx + 1 < argv.length ? argv[idx + 1] : fallback;
}

const OUT_DIR = path.resolve(getArg("--out-dir", path.resolve(__dirname, "../assets")));
const DEPS_DIR = path.resolve(getArg("--deps-dir", process.cwd()));
fs.mkdirSync(OUT_DIR, { recursive: true });

const require = createRequire(path.join(DEPS_DIR, "package.json"));
const { feature } = require("topojson-client");
const d3Geo = require("d3-geo");

const world50m = JSON.parse(
  fs.readFileSync(path.join(DEPS_DIR, "node_modules/world-atlas/countries-50m.json"), "utf8")
);
const us10m = JSON.parse(
  fs.readFileSync(path.join(DEPS_DIR, "node_modules/us-atlas/states-10m.json"), "utf8")
);

function polyPath(proj, coords, close = false) {
  const pts = coords.map((c) => proj(c)).filter(Boolean);
  if (pts.length === 0) return "";
  return (
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") +
    (close ? " Z" : "")
  );
}

// ============================================================================
// 1. JAPAN — Nankai Trough Megaquake (M8–9) Hazard Map (860 x 720)
// ============================================================================
function buildJapanMap() {
  const W = 860, H = 720;
  const countries = feature(world50m, world50m.objects.countries).features;
  const japan = countries.find((f) => String(f.id) === "392");
  const neighbors = countries.filter((f) =>
    ["410", "408", "643", "156", "158"].includes(String(f.id))
  );

  // Explicit Mercator center & scale focused on Honshu, Shikoku, Kyushu & Pacific trench
  const proj = d3Geo.geoMercator()
    .center([136.4, 35.1])
    .scale(2580)
    .translate([460, 365]);
  const pathGen = d3Geo.geoPath(proj);

  // Nankai Trough approximate rupture zone polygon (Suruga Bay -> Enshu -> Kii -> Tosa -> Hyuga-nada)
  const ruptureZone = [
    [138.75, 34.72],
    [138.25, 34.62],
    [137.40, 34.50],
    [136.75, 34.18],
    [135.85, 33.42],
    [134.80, 33.50],
    [133.55, 33.18],
    [132.45, 32.68],
    [131.68, 31.80],
    [132.15, 30.85],
    [133.25, 31.28],
    [134.55, 31.82],
    [135.85, 32.25],
    [137.15, 32.88],
    [138.25, 33.52],
    [139.05, 34.15],
  ];

  // Outer trench axis line
  const trenchAxis = [
    [132.0, 30.65],
    [133.3, 31.12],
    [134.7, 31.70],
    [136.0, 32.12],
    [137.3, 32.78],
    [138.4, 33.48],
    [139.15, 34.12],
  ];

  // 10m+ tsunami coastal alert ribbon hugging Pacific coasts (Shizuoka -> Aichi/Mie -> Wakayama -> Tokushima/Kochi -> Miyazaki)
  const tsunamiCoast = [
    [138.95, 34.68],
    [138.40, 34.72],
    [137.65, 34.65],
    [136.90, 34.30],
    [136.00, 33.48],
    [135.15, 33.85],
    [134.68, 33.58],
    [134.15, 33.28],
    [133.45, 33.48],
    [132.75, 32.78],
    [131.75, 32.00],
    [131.42, 31.40],
  ];

  // City pins & carefully placed non-overlapping label offsets
  const cities = [
    { name: "Tokyo / Chofu", sub: "Target: 72h stay-put", lon: 139.62, lat: 35.67, color: "#2dd4bf", r: 7, lx: 20, ly: -18, anchor: "start", box: true },
    { name: "Shizuoka", sub: "1m+ wave in ~2 min", lon: 138.38, lat: 34.98, color: "#fbbf24", r: 6, lx: -6, ly: -92, anchor: "end" },
    { name: "Nagoya", sub: "", lon: 136.91, lat: 35.18, color: "#e2e8f0", r: 5, lx: -56, ly: -46, anchor: "end" },
    { name: "Osaka", sub: "3–10m bay surge", lon: 135.50, lat: 34.69, color: "#fbbf24", r: 6, lx: -34, ly: -32, anchor: "end" },
    { name: "Kochi · Max 34m", sub: "Kuroshio / Tosashimizu", lon: 133.53, lat: 33.56, color: "#f87171", r: 8, lx: -116, ly: -44, anchor: "end", alert: true },
  ];

  const graticule = d3Geo.geoGraticule().step([4, 4]);
  const gratPath = pathGen(graticule()) || "";
  const neighborPaths = neighbors.map((f) => pathGen(f) || "").join(" ");
  const japanPath = pathGen(japan) || "";
  const rupturePath = polyPath(proj, ruptureZone, true);
  const trenchPath = polyPath(proj, trenchAxis, false);
  const tsunamiPath = polyPath(proj, tsunamiCoast, false);

  // Label position for trench text (in open Pacific ocean SE of Shikoku)
  const trenchLblPos = proj([136.7, 31.65]);
  const coastLblPos = proj([139.4, 33.1]);
  const seaLblPos = proj([133.0, 38.0]);

  const citySvg = cities.map((c) => {
    const [x, y] = proj([c.lon, c.lat]);
    const tx = x + c.lx;
    const ty = y + c.ly;
    const lead = `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${(ty + 4).toFixed(1)}" stroke="${c.color}" stroke-width="1.6" stroke-opacity="0.75"/>`;
    if (c.alert) {
      return `
        ${lead}
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="18" fill="#ef4444" fill-opacity="0.26"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c.r}" fill="#ef4444" stroke="#fef2f2" stroke-width="2.2"/>
        <rect x="${(tx - 186).toFixed(1)}" y="${(ty - 24).toFixed(1)}" width="186" height="48" rx="9" fill="rgba(127,29,29,0.94)" stroke="#f87171" stroke-width="1.5"/>
        <text x="${(tx - 12).toFixed(1)}" y="${(ty - 3).toFixed(1)}" text-anchor="end" fill="#fef2f2" font-size="16" font-weight="800">${c.name}</text>
        <text x="${(tx - 12).toFixed(1)}" y="${(ty + 15).toFixed(1)}" text-anchor="end" fill="#fecaca" font-size="12" font-weight="600">${c.sub}</text>
      `;
    }
    if (c.box) {
      return `
        ${lead}
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#2dd4bf" fill-opacity="0.24"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c.r}" fill="#2dd4bf" stroke="#f0fdfa" stroke-width="2"/>
        <rect x="${(tx + 4).toFixed(1)}" y="${(ty - 22).toFixed(1)}" width="154" height="44" rx="9" fill="rgba(15,23,42,0.94)" stroke="#2dd4bf" stroke-width="1.4"/>
        <text x="${(tx + 14).toFixed(1)}" y="${(ty - 2).toFixed(1)}" text-anchor="start" fill="#f0fdfa" font-size="15" font-weight="800">${c.name}</text>
        <text x="${(tx + 14).toFixed(1)}" y="${(ty + 14).toFixed(1)}" text-anchor="start" fill="#99f6e4" font-size="11.5" font-weight="600">${c.sub}</text>
      `;
    }
    return `
      ${lead}
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c.r}" fill="${c.color}" stroke="#0f172a" stroke-width="1.8"/>
      <text x="${(tx - 5).toFixed(1)}" y="${(ty + 1).toFixed(1)}" text-anchor="${c.anchor}" fill="#f8fafc" font-size="15" font-weight="800" stroke="#0b1220" stroke-width="3.5" paint-order="stroke">${c.name}</text>
      ${c.sub ? `<text x="${(tx - 5).toFixed(1)}" y="${(ty + 17).toFixed(1)}" text-anchor="${c.anchor}" fill="#fde68a" font-size="11.5" font-weight="600" stroke="#0b1220" stroke-width="3" paint-order="stroke">${c.sub}</text>` : ""}
    `;
  }).join("\n");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <radialGradient id="jpOcean" cx="52%" cy="56%" r="65%">
      <stop offset="0%" stop-color="#0f2236"/>
      <stop offset="100%" stop-color="#08101c"/>
    </radialGradient>
    <linearGradient id="ruptureGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ef4444" stop-opacity="0.62"/>
      <stop offset="55%" stop-color="#dc2626" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#f97316" stop-opacity="0.52"/>
    </linearGradient>
    <filter id="glowRed" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="glowCoast" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="5" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <clipPath id="jpClip"><rect x="0" y="0" width="${W}" height="${H}" rx="20"/></clipPath>
  </defs>
  <g clip-path="url(#jpClip)">
    <rect width="${W}" height="${H}" fill="url(#jpOcean)"/>
    <path d="${gratPath}" fill="none" stroke="#334155" stroke-width="0.8" stroke-opacity="0.35"/>
    <path d="${neighborPaths}" fill="#121d2e" stroke="#24344c" stroke-width="0.8"/>

    <!-- Subtle label: Sea of Japan -->
    <text x="${seaLblPos[0].toFixed(1)}" y="${seaLblPos[1].toFixed(1)}" fill="#475569" font-size="14" font-weight="700" letter-spacing="3" text-anchor="middle">SEA OF JAPAN</text>

    <!-- Rupture zone glow & fill -->
    <path d="${rupturePath}" fill="#ef4444" fill-opacity="0.22" filter="url(#glowRed)"/>
    <path d="${rupturePath}" fill="url(#ruptureGrad)" stroke="#f87171" stroke-width="2" stroke-opacity="0.9"/>
    <path d="${trenchPath}" fill="none" stroke="#fecaca" stroke-width="2.2" stroke-dasharray="9 6" stroke-opacity="0.9"/>

    <!-- Japan landmass -->
    <path d="${japanPath}" fill="#1e293b" stroke="#64748b" stroke-width="1.35"/>

    <!-- 10m+ Tsunami coastal belt -->
    <path d="${tsunamiPath}" fill="none" stroke="#fb923c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.38" filter="url(#glowCoast)"/>
    <path d="${tsunamiPath}" fill="none" stroke="#f59e0b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Labels inside Pacific Ocean -->
    <g transform="translate(${trenchLblPos[0].toFixed(1)}, ${trenchLblPos[1].toFixed(1)})">
      <rect x="-132" y="-18" width="264" height="44" rx="10" fill="rgba(69,10,10,0.88)" stroke="rgba(248,113,113,0.75)" stroke-width="1.4"/>
      <text x="0" y="1" text-anchor="middle" fill="#fecaca" font-size="13.5" font-weight="800" letter-spacing="0.8">NANKAI TROUGH ZONE</text>
      <text x="0" y="17" text-anchor="middle" fill="#fca5a5" font-size="11.5" font-weight="600">Magnitude 8–9 Rupture Axis</text>
    </g>

    <g transform="translate(${coastLblPos[0].toFixed(1)}, ${coastLblPos[1].toFixed(1)})">
      <text x="0" y="0" text-anchor="end" fill="#fcd34d" font-size="13" font-weight="800" stroke="#08101c" stroke-width="3" paint-order="stroke">10m+ Tsunami Belt</text>
      <text x="0" y="16" text-anchor="end" fill="#fde68a" font-size="11.5" font-weight="600" stroke="#08101c" stroke-width="3" paint-order="stroke">13 Pacific Prefectures</text>
    </g>

    <!-- City markers -->
    ${citySvg}

    <!-- Map legend (bottom-left) -->
    <g transform="translate(22, ${H - 112})">
      <rect width="260" height="90" rx="12" fill="rgba(11,18,32,0.9)" stroke="rgba(148,163,184,0.3)" stroke-width="1.2"/>
      <rect x="14" y="16" width="24" height="12" rx="3" fill="#dc2626" fill-opacity="0.7" stroke="#f87171"/>
      <text x="48" y="27" fill="#e2e8f0" font-size="13" font-weight="600">Rupture Zone (M8–9)</text>
      <line x1="14" y1="47" x2="38" y2="47" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/>
      <text x="48" y="51" fill="#e2e8f0" font-size="13" font-weight="600">10m+ Tsunami Coast</text>
      <circle cx="26" cy="70" r="6" fill="#2dd4bf" stroke="#f0fdfa" stroke-width="1.6"/>
      <text x="48" y="75" fill="#e2e8f0" font-size="13" font-weight="600">Demo Area (Chofu, Tokyo)</text>
    </g>
    <text x="${W - 18}" y="${H - 16}" text-anchor="end" fill="#64748b" font-size="11">Map data: Natural Earth (public domain) · Overlay schematic from Cabinet Office 2025</text>
  </g>
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="20" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="1.5"/>
</svg>`;

  const out = path.join(OUT_DIR, "map_jp.svg");
  fs.writeFileSync(out, svg, "utf8");
  console.log(`Wrote ${out} (${(svg.length / 1024).toFixed(1)} KB)`);
}

// ============================================================================
// 2. UNITED STATES — Cascadia, San Andreas & New Madrid Map (1140 x 620)
// ============================================================================
function buildUsMap() {
  const W = 1140, H = 620;
  const statesAll = feature(us10m, us10m.objects.states).features;
  // Exclude Alaska (02), Hawaii (15), and territories (> 56)
  const states = statesAll.filter((f) => {
    const id = String(f.id).padStart(2, "0");
    return id !== "02" && id !== "15" && Number(id) <= 56;
  });

  // Lower-48 Albers projection with open Pacific & NE margins for non-overlapping callouts
  const proj = d3Geo.geoAlbers()
    .parallels([29.5, 45.5])
    .rotate([96, 0])
    .center([0, 38.0])
    .scale(1040)
    .translate([635, 338]);
  const pathGen = d3Geo.geoPath(proj);

  // Highlighted state groups (FIPS)
  const cascadiaStates = new Set(["53", "41"]); // WA, OR
  const sanAndreasStates = new Set(["06"]); // CA
  const newMadridStates = new Set(["05", "17", "18", "21", "28", "29", "47", "01"]); // 8 states

  // Offshore Cascadia Subduction Zone (Vancouver Is. -> N. California Mendocino)
  const cascadiaZone = [
    [-126.9, 49.0],
    [-125.6, 48.8],
    [-124.8, 46.8],
    [-124.6, 44.5],
    [-124.6, 42.3],
    [-124.5, 40.3],
    [-125.7, 40.3],
    [-126.0, 42.5],
    [-126.1, 44.8],
    [-126.5, 47.0],
  ];
  const cascadiaAxis = [
    [-126.4, 48.9],
    [-125.7, 46.8],
    [-125.5, 44.5],
    [-125.4, 42.3],
    [-125.2, 40.3],
  ];

  // San Andreas Fault schematic trace (Cape Mendocino -> Bay Area -> Carrizo -> Salton Sea)
  const sanAndreasLine = [
    [-124.3, 40.3],
    [-123.7, 39.0],
    [-122.5, 37.7],
    [-121.4, 36.6],
    [-120.2, 35.6],
    [-119.3, 34.9],
    [-118.1, 34.4],
    [-117.0, 34.0],
    [-115.7, 33.2],
  ];

  const statePaths = states.map((f) => {
    const id = String(f.id).padStart(2, "0");
    let fill = "#162133";
    let stroke = "#334155";
    let sw = 1.0;
    if (cascadiaStates.has(id)) {
      fill = "#2d1d29";
      stroke = "#f87171";
      sw = 1.25;
    } else if (sanAndreasStates.has(id)) {
      fill = "#2b211a";
      stroke = "#fbbf24";
      sw = 1.25;
    } else if (newMadridStates.has(id)) {
      fill = "#241d2e";
      stroke = "#a78bfa";
      sw = 1.0;
    }
    return `<path d="${pathGen(f) || ""}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="0.72"/>`;
  }).join("\n");

  const cascadiaPath = polyPath(proj, cascadiaZone, true);
  const cascadiaAxisPath = polyPath(proj, cascadiaAxis, false);
  const saPath = polyPath(proj, sanAndreasLine, false);

  const nm = proj([-89.8, 36.3]);
  const seattle = proj([-122.33, 47.61]);
  const la = proj([-118.24, 34.05]);
  const memphis = proj([-90.05, 35.15]);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <radialGradient id="usOcean" cx="45%" cy="50%" r="70%">
      <stop offset="0%" stop-color="#0f2236"/>
      <stop offset="100%" stop-color="#08101c"/>
    </radialGradient>
    <radialGradient id="nmGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#c084fc" stop-opacity="0.58"/>
      <stop offset="48%" stop-color="#9333ea" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/>
    </radialGradient>
    <filter id="glowUS" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="6" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <clipPath id="usClip"><rect x="0" y="0" width="${W}" height="${H}" rx="20"/></clipPath>
  </defs>
  <g clip-path="url(#usClip)">
    <rect width="${W}" height="${H}" fill="url(#usOcean)"/>

    <!-- Lower-48 States -->
    ${statePaths}

    <!-- New Madrid Seismic Zone glow -->
    <circle cx="${nm[0].toFixed(1)}" cy="${nm[1].toFixed(1)}" r="96" fill="url(#nmGlow)"/>
    <circle cx="${nm[0].toFixed(1)}" cy="${nm[1].toFixed(1)}" r="42" fill="none" stroke="#c084fc" stroke-width="1.8" stroke-dasharray="6 5" stroke-opacity="0.85"/>

    <!-- Cascadia Subduction Zone -->
    <path d="${cascadiaPath}" fill="#ef4444" fill-opacity="0.34" filter="url(#glowUS)"/>
    <path d="${cascadiaPath}" fill="#dc2626" fill-opacity="0.52" stroke="#f87171" stroke-width="2"/>
    <path d="${cascadiaAxisPath}" fill="none" stroke="#fecaca" stroke-width="2" stroke-dasharray="7 5"/>

    <!-- San Andreas Fault -->
    <path d="${saPath}" fill="none" stroke="#f59e0b" stroke-width="7.5" stroke-linecap="round" stroke-opacity="0.35" filter="url(#glowUS)"/>
    <path d="${saPath}" fill="none" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round"/>

    <!-- City Pins -->
    <circle cx="${seattle[0].toFixed(1)}" cy="${seattle[1].toFixed(1)}" r="12" fill="#2dd4bf" fill-opacity="0.28"/>
    <circle cx="${seattle[0].toFixed(1)}" cy="${seattle[1].toFixed(1)}" r="6" fill="#2dd4bf" stroke="#f0fdfa" stroke-width="1.8"/>
    <text x="${(seattle[0] + 12).toFixed(1)}" y="${(seattle[1] + 4).toFixed(1)}" fill="#f0fdfa" font-size="14" font-weight="800" stroke="#08101c" stroke-width="3.5" paint-order="stroke">Seattle</text>

    <circle cx="${la[0].toFixed(1)}" cy="${la[1].toFixed(1)}" r="11" fill="#fbbf24" fill-opacity="0.25"/>
    <circle cx="${la[0].toFixed(1)}" cy="${la[1].toFixed(1)}" r="5.5" fill="#fbbf24" stroke="#08101c" stroke-width="1.6"/>
    <text x="${(la[0] + 12).toFixed(1)}" y="${(la[1] + 5).toFixed(1)}" fill="#fef3c7" font-size="14" font-weight="800" stroke="#08101c" stroke-width="3.5" paint-order="stroke">Los Angeles</text>

    <circle cx="${memphis[0].toFixed(1)}" cy="${memphis[1].toFixed(1)}" r="11" fill="#c084fc" fill-opacity="0.28"/>
    <circle cx="${memphis[0].toFixed(1)}" cy="${memphis[1].toFixed(1)}" r="5.5" fill="#c084fc" stroke="#08101c" stroke-width="1.6"/>
    <text x="${(memphis[0] + 12).toFixed(1)}" y="${(memphis[1] + 5).toFixed(1)}" fill="#f3e8ff" font-size="14" font-weight="800" stroke="#08101c" stroke-width="3.5" paint-order="stroke">Memphis</text>

    <!-- Callout 1: Cascadia (open Pacific west of WA/OR) -->
    <line x1="${(proj([-125.7, 45.0])[0]).toFixed(1)}" y1="${(proj([-125.7, 45.0])[1]).toFixed(1)}" x2="254" y2="156" stroke="#f87171" stroke-width="1.8" stroke-opacity="0.9"/>
    <g transform="translate(18, 102)">
      <rect width="236" height="104" rx="14" fill="rgba(69,10,10,0.94)" stroke="#f87171" stroke-width="1.6"/>
      <text x="14" y="27" fill="#fecaca" font-size="15.5" font-weight="800">Cascadia · M8.7–9.2</text>
      <text x="14" y="49" fill="#fee2e2" font-size="12.5" font-weight="600">15–30m tsunami (15–30 min)</text>
      <text x="14" y="70" fill="#fca5a5" font-size="12.5" font-weight="600">13k–25k deaths · 27k+ injured</text>
      <text x="14" y="90" fill="#fcd34d" font-size="12" font-weight="800">FEMA Goal: “2 Weeks Ready”</text>
    </g>

    <!-- Callout 2: San Andreas (open Pacific SW of CA) -->
    <line x1="${(proj([-121.0, 36.2])[0]).toFixed(1)}" y1="${(proj([-121.0, 36.2])[1]).toFixed(1)}" x2="254" y2="394" stroke="#fbbf24" stroke-width="1.8" stroke-opacity="0.9"/>
    <g transform="translate(18, 356)">
      <rect width="236" height="92" rx="14" fill="rgba(69,26,3,0.94)" stroke="#fbbf24" stroke-width="1.6"/>
      <text x="14" y="27" fill="#fef3c7" font-size="15.5" font-weight="800">San Andreas · M7.8</text>
      <text x="14" y="49" fill="#fde68a" font-size="12.5" font-weight="600">“The Big One” (USGS ShakeOut)</text>
      <text x="14" y="70" fill="#fed7aa" font-size="12" font-weight="600">Aqueduct breaks, fires &amp; outages</text>
    </g>

    <!-- Callout 3: New Madrid (upper-right clear margin above New England/Great Lakes) -->
    <line x1="${(nm[0] + 24).toFixed(1)}" y1="${(nm[1] - 34).toFixed(1)}" x2="862" y2="128" stroke="#c084fc" stroke-width="1.8" stroke-opacity="0.9"/>
    <g transform="translate(838, 24)">
      <rect width="276" height="104" rx="14" fill="rgba(46,16,101,0.94)" stroke="#c084fc" stroke-width="1.6"/>
      <text x="16" y="27" fill="#f3e8ff" font-size="15.5" font-weight="800">New Madrid · M7.7</text>
      <text x="16" y="49" fill="#e9d5ff" font-size="13" font-weight="600">8 central states impacted</text>
      <text x="16" y="70" fill="#d8b4fe" font-size="12.5" font-weight="600">2.6M blackouts · 7.2M displaced</text>
      <text x="16" y="90" fill="#cbd5e1" font-size="11.5" font-weight="600">FEMA / MAE Center scenario</text>
    </g>

    <!-- Footer attribution -->
    <text x="${W - 18}" y="${H - 16}" text-anchor="end" fill="#64748b" font-size="11">Map data: US Census / Natural Earth (public domain) · Overlays schematic from FEMA / USGS</text>
  </g>
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="20" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="1.5"/>
</svg>`;

  const out = path.join(OUT_DIR, "map_us.svg");
  fs.writeFileSync(out, svg, "utf8");
  console.log(`Wrote ${out} (${(svg.length / 1024).toFixed(1)} KB)`);
}

buildJapanMap();
buildUsMap();
