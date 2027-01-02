# Survive72 — Contest Demo Video Script & Storyboard

> [!NOTE]
> Finalized script (v2) with expanded Nankai Trough scale (80% within 30 yrs, 34m max tsunami, 298,000 projected deaths), household stockpile gaps, and US earthquake risk context for international English-speaking judges.

## 1. Video Overview & Production Specs

| Item | Specification |
| :--- | :--- |
| **Title** | *Survive72 — Playable 72-Hour Disaster Survival Rehearsal on AWS Amplify* |
| **Target Duration** | **~2:46–2:53** (strictly under the **3:00** contest limit; **401 spoken words**) |
| **Language** | **100% English** (UI, voiceover, on-screen callouts, burned-in subtitles; no EN/JA toggle segment) |
| **Audio** | Calm male Neural TTS (`en-US-AndrewNeural` via `edge-tts`) + subtle ambient pad BGM + burned-in English subtitles & standalone `.srt` / `.ass` |
| **Format** | `1920×1080`, 30fps, H.264/AAC `.mp4` |
| **Contest Category** | **Social Good** (`#AWSAmplifyCompetition`) |
| **Capture Strategy** | Live browser recordings & high-res screenshots of `https://survive72.amplify.app/` (incl. live RLS share page) + custom `1920×1080` motion slides |
| **Live App URL** | https://survive72.amplify.app/ |
| **Live Share URL** | https://survive72.amplify.app/share/b274d0d8-9daf-4a4c-b1ae-6fea9aa50225 |
| **GitHub Repo** | https://github.com/kazuu-bp/survive72 |

---

## 2. Judging Criteria & Submission Requirements Matrix

| Criterion / Requirement | Weight | Covered In | How Survive72 Proves It |
| :--- | :---: | :--- | :--- |
| **Storytelling** | 25% | Scenes 1, 3, 4, 5, 8 | Nankai Trough scale & preparedness gap + US risk parallels → winter-quake self-check → official disaster dispatches & Hour 36 failure → `RANK S` upgrade → live share & printable fridge card |
| **Usefulness & Impact** | 25% | Scenes 1–5 | Social Good impact for young families: Zero-PII local shelter lookup, realistic hourly disaster dispatches, quantified supply gaps, safety notes (CO poisoning / DVT), neighbor mutual aid |
| **Technical Innovation** | 25% | Scenes 2, 5, 6 | 3-layer Zero-PII privacy, live Bedrock Converse (Nova Lite) + AgentCore Web Search (`InvokeWebSearch`), PostgreSQL 17 RLS + `SECURITY DEFINER` RPC, 0-byte local print card |
| **Craft & Execution** | 25% | Scenes 2–7 | Zero-friction Guest Mode, crisp low-text UI, deterministic 6-turn simulation with beat-by-beat disaster dispatches, 91 Vitest unit tests, Playwright E2E, RLS verification |
| **Live Amplify URL** | Mandatory | Scenes 1–5, 8 | Real recordings captured directly from `https://survive72.amplify.app/` |
| **AWS Agent Toolkit Skill Proof** | Mandatory | Scene 7 | Vendored `aws-amplify` v3 skill (`.agents/skills/aws-amplify/`), local Docker/Mailpit loop, and `docs/build-journal.md` |
| **GitHub Repo & Cost to Run** | Mandatory | Scenes 7–8 | `kazuu-bp/survive72`, Amplify Basic (`$0/month`), AgentCore free tier (`$0`), capped Nova Lite → **`$0.00–$0.50` total** |

---

## 3. Scene-by-Scene Storyboard & Spoken Script (8 Scenes)

### Scene 1 — Hook: Nankai Trough Scale, Preparedness Gap & US Risks
- **Timecode / Duration**: `0:00–0:26` (~26s)
- **Visual Source**: `Motion Slide` (`slide_01_title.png`) → crossfade to `01_intro.png` (`https://survive72.amplify.app/` `#view-intro`)
- **UI Actions / Visuals**:
  - Open on a dark slate/amber title card with top badge **`BUILT ON AWS AMPLIFY · SOCIAL GOOD`** and **`JAPAN & US EARTHQUAKE PREPAREDNESS`**.
  - Right panel (**Nankai Trough Megaquake — Cabinet Office 2025**): 3 bold KPI tiles (**`~80%`** within 30 yrs · **`34m`** max tsunami · **`298K`** projected deaths) + **Household Stockpile Gap** bars (**`46.1%`** Basic Quake Supplies · **`27.2%`** Portable Toilets 3+ days · **`18.6%`** Cold-Weather Gear 3+ days).
  - Left panel: **Survive72** title + **US Megaquake Risks** callout (`Cascadia M9 · 15–30m tsunami · 13k–25k deaths · FEMA "2 Weeks Ready"` · `San Andreas M7.8 · New Madrid M7.7`).
  - Crossfade to live Intro screen (`#view-intro`) for the final ~6.2s when introducing Survive72.
- **English Narration** *(65 words)*:
  > Japan faces an 80% chance of a Nankai Trough megaquake within 30 years — projected to trigger 34-meter tsunamis and up to 298,000 deaths. Although officials urge days of home stockpiling, only 27% stock portable toilets and under 19% keep winter gear. The US faces similar catastrophic quake risks, from Cascadia to San Andreas, making stockpiles just as critical. Survive72 lets families self-check their winter-quake readiness.
- **日本語訳・出典メモ**:
  - 訳：「日本では30年以内に約80%の確率で南海トラフ巨大地震が想定され、最大34mの津波と最大29万8,000人の死者が予測されています。政府は数日分以上の自宅備蓄を呼びかけていますが、携帯トイレを備えている家庭はわずか27%、防寒対策は19%未満です。アメリカでもカスケードやサンアンドレアスなど同様の巨大地震リスクがあり、備蓄は同じくらい重要です。Survive72は、真冬の地震への備えを家族でセルフチェックできるアプリです。」
  - 出典：内閣府「南海トラフ巨大地震（2025年3月31日最大想定）」、内閣府「防災に関する世論調査（令和7年8月調査）」(`survey.gov-online.go.jp`)、FEMA Region X / USGS（Cascadia M8.7–9.2, 13k–25k deaths, 15–30m tsunami, "2 Weeks Ready"）。

---

### Scene 2 — Zero-Friction Guest Mode, Zero-PII Guard & Japan/US Lookup
- **Timecode / Duration**: `0:26–0:49` (~23s)
- **Visual Source**: `Live Recording` (`https://survive72.amplify.app/` → `/?step=setup`)
- **UI Actions / Visuals**:
  1. Click **`Start`** (`#intro-start-btn`) — zero sign-in required.
  2. Type `182-0026 Chofu 1-2-3` into `#area-input` → highlight `#pii-guard-notice` (`Street details stripped`) as street details are removed client-side before leaving the browser.
  3. Click **`Search`** (`#area-lookup-btn`) → resolved **Chofu, Tokyo (182-0026)** with official citations and auto-matched **Nankai Trough (M8–9)** scenario.
  4. Click `#preset-btn-98109` (`Seattle`) briefly to show **Seattle, WA (98109)** auto-matching **Cascadia M9**, then switch back to `#preset-btn-182-0026` (`Chofu`).
  5. Pan across **Step A** water guess (`1L/person/day`), **Step B** household (`2 Adults, 2 Children, Infant, Meds, Family car`), and **Step C** 8-card starter kit (`12L water`, `0 portable toilets`, `Blankets` only).
- **English Narration** *(56 words)*:
  > Start instantly in Guest Mode — no sign-in needed. Type a street address, and our Zero-PII guard strips street numbers before leaving the browser. Amazon Bedrock Nova Lite and AgentCore Web Search resolve local shelters, water stations, and Nankai Trough — or switch to US presets like Seattle's Cascadia M9. Then guess water needs and pick your kit.
- **日本語訳・メモ**:
  - 訳：「サインイン不要のゲストモードで即開始。番地混じりの住所を入れても、ブラウザを出る前にZero-PIIガードが番地を削除します。Bedrock Nova LiteとAgentCore Web Searchが地域の避難所・給水所と南海トラフを取得し、シアトルのCascadia M9など米国プリセットにも切替可能。直感の水の量を答え、今の備蓄を選びます。」

---

### Scene 3 — Act 1: Realistic Disaster Dispatches & Hour 36 Failure
- **Timecode / Duration**: `0:49–1:18` (~29s)
- **Visual Source**: `Live Recording` (`/play`) + `Screenshot + Zoom` (`07_play_hour36_failure.png`)
- **UI Actions / Visuals**:
  1. Click **`Start 72h Game with This Kit`** (`#start-challenge-btn`) → land on `/play`.
  2. Show the **4 Survival Gauges** (`Warmth`, `Water & Food`, `Sanitation`, `Power`) plus remaining counters (`Water left: 12L`, `Toilets left: 0`).
  3. **Turn 1 (*Power & Water Out*, Choice B)**: dwell on hour-by-hour **disaster dispatch cards** (`#timeline-event-card`) built from official estimates — `INFRA` (Max Shindo 7, 29.5M lose power, rail halted), `TSUNAMI` (Tsunami warning, 13 prefs face 10m+), `INFRA` (36.9M lose water, mobile lines severely congested).
  4. **Turn 2 (*Freezing Night 1*, Choice B)**: `COLD` (Icy floors, 1yo wakes crying from cold) and `HOME` (24h elapsed — up to 35.7M face sewer disruption).
  5. **Turn 3 (*No Flush Toilets*, Choice B)**: **Sanitation** flashes warning icons and drains monotonically to `0`.
  6. Hold on **`FAILED AT HOUR 36`** (`#outcome-failure-card`): root cause, **Water guess reveal** (`1L/day → 3L/day = 36L total · 24L short`), deficits list, and CO safety warning.
- **English Narration** *(64 words)*:
  > Across six twelve-hour turns, Survive72 goes beyond choices — hour-by-hour disaster dispatches unfold from official estimates: Shindo 7 blackouts, tsunami warnings, congested mobile lines, freezing floors waking a toddler, and widespread sewer shutoffs — helping families picture what really happens. Our starter kit — 12 liters of water, zero portable toilets — drains Sanitation to zero by Hour 36, revealing a 24-liter water gap and carbon monoxide risks.
- **日本語訳・メモ**:
  - 訳：「12時間×6ターンでSurvive72は選択肢だけでなく、公的想定に基づく1〜2時間ごとの災害状況（震度7停電、津波警報、携帯輻輳、床の冷えと夜泣き、下水道停止）を表示し、実際に起きる状況をリアルに想像させます。水12L・携帯トイレ0の標準キットは36時間目で衛生が枯渇し、水24L不足とCO中毒リスクが明らかになります。」

---

### Scene 4 — Act 2: Fix Blind Spots & Clear 72 Hours at RANK S
- **Timecode / Duration**: `1:18–1:37` (~19s)
- **Visual Source**: `Live Recording` (`/?fix=...` → `/play`, sped-up montage) + hold on `09_play_rank_s_victory.png`
- **UI Actions / Visuals**:
  1. Click **`Adjust Kit & Retry`** (`#fix-and-retry-btn`) → shortfall cards highlighted with **`Short`** badges.
  2. Upgrade all 8 cards to full 72h target: `36L` water, `36` meals, `50` portable toilets, `25` diapers, `20,000mAh+` + `Light ready`, `6` gas cans, `Tent+Kit`, `Neighbor: Agreed`.
  3. Fast-paced montage across Turns 1–6 choosing prepared Option A actions.
  4. Hold on **`72H SURVIVED · RANK S`** (`#outcome-victory-card`).
- **English Narration** *(46 words)*:
  > Back on setup, every shortfall is highlighted. Upgrade all eight cards — portable toilets, 36 liters of water, gas canisters, a thermal tent kit, lighting, and a neighbor agreement — and retry. Coordinated turns, ventilated cooking, and daytime car charging carry our family through 72 hours: Rank S.
- **日本語訳・メモ**:
  - 訳：「設定画面に戻ると不足項目がハイライトされます。携帯トイレ・水36L・カセットボンベ・テント・照明・ご近所との約束など8カードを強化して再挑戦。換気した調理や昼間の車充電といった行動で72時間を乗り切り、RANK Sに到達します。」

---

### Scene 5 — Act 3: Action Plan, Live RLS Share Link & Zero-Server Fridge Card
- **Timecode / Duration**: `1:37–2:03` (~26s)
- **Visual Source**: `Live Recording` (`/plan` + live share URL `https://survive72.amplify.app/share/b274d0d8-9daf-4a4c-b1ae-6fea9aa50225` + Fridge Card hold)
- **UI Actions / Visuals**:
  1. Click **`View Plan & Fridge Card`** (`#open-plan-btn`). Scroll through **Section 1–2** checklists and **If You Have a Car** panel.
  2. Cut to the **live production RLS-protected Neighbor Share page** at `https://survive72.amplify.app/share/b274d0d8-9daf-4a4c-b1ae-6fea9aa50225` (`#share-buddy-card`), showing public shelter, water station, mutual-aid role, checklist, and *"Public shelter & kit fields only."*
  3. Return to `/plan` **Section 4 (*Family Emergency Card*)** with **`Browser only · Never sent to server`** badge. Fill sample reunion spot and allergy note → hold on the live 1-page `@media print` card.
- **English Narration** *(60 words)*:
  > The Action Plan turns that run into checklists, extras, and winter car safety tips. Here is a live Neighbor Share link backed by PostgreSQL Row Level Security: neighbors see only the shelter, water station, role, and kit — never your stock, email, or notes. Finally, print the one-page fridge card, generated strictly in your browser with zero bytes sent to AWS.
- **日本語訳・メモ**:
  - 訳：「アクションプランはクリア結果をチェックリストや車中泊の注意点に変換します。こちらはPostgreSQL RLSで保護された実際の共有リンクです。相手に見えるのは避難所・給水所・役割・キットのみで、備蓄数やメール・メモは非公開です。最後はブラウザ内だけで生成される冷蔵庫用カード（AWS送信0バイト）。」

---

### Scene 6 — Under the Hood: AWS Amplify Architecture & Security
- **Timecode / Duration**: `2:03–2:25` (~22s)
- **Visual Source**: `Motion Slide` (`slide_06_architecture.png`)
- **Visual Layout**:
  - **Left (Browser / Edge)**: Next.js 16 + Tailwind CSS v4 + Zero-PII Guard + 0-byte printable card (`window.print()`).
  - **Center (New AWS Amplify — `amplify.jsonc`)**: Managed **PostgreSQL 17** + **Better Auth** (built-in `$0` email verification, password reset, cascading account deletion) + PostgREST Data API + **100% RLS** (`household_plans` zero `anon` grant; `api_rate_limits` server-only; `get_buddy_plan(p_token uuid)` `SECURITY DEFINER`, 10 public columns).
  - **Right (AI & Search)**: `/api/area-lookup` → Amazon Bedrock Converse (**Nova Lite**, `maxTokens: 1024`, max 3 rounds / 4 queries) + **AgentCore Web Search (`InvokeWebSearch`)** + offline presets.
  - **Bottom Verification Strip** (positioned above the 104px subtitle safe zone): `91 Vitest Tests` · `Playwright E2E` · `local db lint` · `2-User / anon RLS Check`.
- **English Narration** *(54 words)*:
  > Under the hood, Survive72 runs on the new AWS Amplify with Next.js 16, managed PostgreSQL 17, Better Auth, and email verification. Every table enforces Row Level Security with zero anonymous access to private plans, plus a SECURITY DEFINER RPC for sharing. Bedrock calls are capped, rate-limited, and verified by automated RLS and E2E tests.
- **日本語訳・メモ**:
  - 訳：「裏側は新しいAWS Amplify上でNext.js 16、PostgreSQL 17、Better Auth（メール認証込み）が稼働。全テーブルでRLSを徹底し、プライベート計画への匿名アクセスはゼロ。共有はSECURITY DEFINER RPCのみに限定し、Bedrock呼出も上限・レート制限・自動テストで守っています。」

---

### Scene 7 — Built with AWS Agent Toolkit & Running Cost
- **Timecode / Duration**: `2:25–2:40` (~15s)
- **Visual Source**: `Motion Slide` (`slide_07_toolkit_cost.png`)
- **Visual Layout**:
  - **Left Panel — AWS Agent Toolkit Evidence**: `aws-amplify` v3 skill at `.agents/skills/aws-amplify/`, `aws amplifygen3 local run` (Docker Postgres, Auth, Mailpit) + `local db lint`, and `docs/build-journal.md`.
  - **Right Panel — Running Cost Breakdown**: Amplify Basic (`$0 / mo`), Auth & Email (`$0`), AgentCore Web Search free tier (`$0`), Bedrock Nova Lite capped (`~$0.00–$0.50`) → **Total: `$0.00–$0.50`**.
- **English Narration** *(38 words)*:
  > Built with the AWS Agent Toolkit's Amplify v3 skill, local Docker emulators, and a full build journal. Between Amplify's free Basic plan, AgentCore's free search tier, and capped Nova Lite calls, total running cost stays under fifty cents.
- **日本語訳・メモ**:
  - 訳：「AWS Agent ToolkitのAmplify v3スキル、ローカルDockerエミュレータ、詳細な開発ジャーナルを活用して構築。Amplify無料Basicプラン・AgentCore無料枠・Nova Lite上限設計により、運用コストは総額50セント未満です。」

---

### Scene 8 — Closing & Call to Action
- **Timecode / Duration**: `2:40–2:49` (~9s)
- **Visual Source**: `Motion Slide` (`slide_08_closing.png`)
- **Visual Layout**:
  - Headline: **Rehearse the storm before it hits.**
  - Live App: **`https://survive72.amplify.app/`** · GitHub: **`github.com/kazuu-bp/survive72`**
  - Footer Tag: **`Social Good · #AWSAmplifyCompetition`** (positioned cleanly above the 104px subtitle safe zone)
- **English Narration** *(18 words)*:
  > Try Survive72 live right now — no sign-up needed — and help every family rehearse before the lights go out.
- **日本語訳・メモ**:
  - 訳：「今すぐ登録なしでSurvive72を試してください。停電する前に、すべての家族が予行演習できるように。」

---

## 4. Narration Timing Summary

| Scene | Section | Target Window | Spoken Words |
| :--- | :--- | :---: | :---: |
| 1 | Hook: Nankai Trough Scale, Gap & US Risks | ~26s | 65 |
| 2 | Guest Mode, Zero-PII & Japan/US Lookup | ~23s | 56 |
| 3 | Act 1: Disaster Dispatches & Hour 36 Failure | ~29s | 64 |
| 4 | Act 2: Upgrade to RANK S | ~19s | 46 |
| 5 | Act 3: Plan, Live RLS Share & 0-Byte Card | ~26s | 60 |
| 6 | Amplify Architecture & Security | ~22s | 54 |
| 7 | Agent Toolkit Proof & Running Cost | ~15s | 38 |
| 8 | Closing & CTA | ~9s | 18 |
| **Total** | **Full Demo Video** | **~2:49** | **401** |

---

## 5. Reproduction & Repository Files

All portable production scripts, subtitles, screenshots, and slides live under `docs/demo-video/`:
- `script.md` — this script & storyboard
- `survive72_demo.srt` / `survive72_demo.ass` — English subtitle files synced to `en-US-AndrewNeural`
- `screenshots/` — 12 high-res `1920×1080` production captures
- `slides/` — 4 custom `1920×1080` slides (with 104px bottom subtitle safe zone)
- `scripts/` — `capture_live.py`, `render_slides.py`, `build_audio.py`, `assemble_video.py`
- `README.md` — reproduction commands
