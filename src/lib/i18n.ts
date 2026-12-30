import type { GaugeKey, Locale } from "./types";

export const GAUGE_LABELS: Record<Locale, Record<GaugeKey, string>> = {
  en: {
    warmth: "Warmth",
    water: "Water / Feed",
    sanitation: "Sanitation",
    power: "Power / Info",
    calm: "Kids Calm",
  },
  ja: {
    warmth: "暖かさ",
    water: "水・ミルク/食料",
    sanitation: "トイレ・衛生",
    power: "電力・照明/通信",
    calm: "子どもの安心",
  },
};

export interface Dictionary {
  appName: string;
  nav: {
    setup: string;
    play: string;
    plan: string;
    guestBadge: string;
    signIn: string;
    signOut: string;
  };
  setup: {
    gameBadge: string;
    heroTitle: string;
    heroSub: string;
    quickStart: string;
    readyToPlayHint: string;
    areaHeading: string;
    areaPlaceholder: string;
    areaLookupBtn: string;
    areaLookingUp: string;
    areaPrivacyCue: string;
    areaPiiStripped: string;
    areaRateLimited: string;
    areaGuestRateLimited: string;
    sourcePreset: string;
    sourceAgentCore: string;
    shelterLabel: string;
    waterLabel: string;
    winterLowLabel: string;
    walkMinLabel: string;
    heatLossLabel: string;
    riskHigh: string;
    riskExtreme: string;
    riskModerate: string;
    sourcesToggle: string;
    profileHeading: string;
    profileFixedBadge: string;
    profileChips: {
      housing: string;
      season: string;
      adults: string;
      child4: string;
      child1: string;
      car: string;
    };
    deckHeading: string;
    deckSub: string;
    fixBannerTitle: string;
    applyRecommended: string;
    resetStarter: string;
    missingHighlight: string;
    stocked: string;
    notStocked: string;
    startChallenge: string;
    cardsSelected: string;
  };
  play: {
    hourLabel: string;
    turnLabel: string;
    resetBtn: string;
    editDeckBtn: string;
    gaugesHeading: string;
    eventHeading: string;
    choosePrompt: string;
    startBadge: string;
    startTitle: string;
    startSub: string;
    inProgressBadge: string;
    turnHeading: string;
    endedFailedBadge: string;
    endedVictoryBadge: string;
    deckCountLabel: string;
    forecastNote: string;
    willFailBadge: string;
    previewBadge: string;
    previewFailSuffix: string;
    requiresCard: string;
    lockedTag: string;
    turnHistory: string;
    phase: Record<number, string>;
    turn: Record<
      number,
      {
        title: string;
        prompt: string;
        choiceA: string;
        choiceB: string;
        choiceC: string;
        tagA: string;
        tagB: string;
        tagC: string;
      }
    >;
    outcome: {
      failedBadge: string;
      survivedBadge: string;
      rankLabel: string;
      rootCauseLabel: string;
      recommendedLabel: string;
      fixAndRetry: string;
      goToPlan: string;
      retrySame: string;
      savedRunNote: string;
      cause: Record<GaugeKey, string>;
    };
  };
  plan: {
    title: string;
    noWinBadge: string;
    savePlanBtn: string;
    savingBtn: string;
    savedBadge: string;
    signInToSave: string;
    shoppingHeading: string;
    shoppingSub: string;
    shoppingEmpty: string;
    shareHeading: string;
    sharedLabel: string;
    neverSharedLabel: string;
    sharedItems: string[];
    neverSharedItems: string[];
    buddyRoleLabel: string;
    buddyRoleDefault: string;
    privateNotesLabel: string;
    privateNotesPlaceholder: string;
    generateShareBtn: string;
    copyShareBtn: string;
    copiedBadge: string;
    revokeShareBtn: string;
    openShareBtn: string;
    shareActiveBadge: string;
    shareDisabledBadge: string;
    printHeading: string;
    zeroServerBadge: string;
    localStreetLabel: string;
    localStreetPlaceholder: string;
    localPhoneLabel: string;
    localPhonePlaceholder: string;
    localAllergiesLabel: string;
    localAllergiesPlaceholder: string;
    printBtn: string;
    cardTitle: string;
    cardSubtitle: string;
    cardLocalOnlyTag: string;
    cardShelter: string;
    cardWater: string;
    cardChecklist: string;
    cardBuddyRole: string;
    cardContacts: string;
    cardFooter: string;
  };
  share: {
    badge: string;
    title: string;
    shelterLabel: string;
    waterLabel: string;
    winterLabel: string;
    walkLabel: string;
    buddyRoleLabel: string;
    checklistLabel: string;
    updatedLabel: string;
    privacyNote: string;
    notFoundTitle: string;
    notFoundDesc: string;
    backHome: string;
    loading: string;
  };
  auth: {
    signInTitle: string;
    signUpTitle: string;
    tabSignIn: string;
    tabSignUp: string;
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    submitSignIn: string;
    submitSignUp: string;
    submitting: string;
    guestNote: string;
    errors: {
      invalidCreds: string;
      passwordShort: string;
      userExists: string;
      unreachable: string;
      generic: string;
    };
  };
}

export const DICT: Record<Locale, Dictionary> = {
  en: {
    appName: "Survive72",
    nav: {
      setup: "1. Setup",
      play: "2. Play",
      plan: "3. Plan",
      guestBadge: "Guest",
      signIn: "Sign In",
      signOut: "Sign Out",
    },
    setup: {
      gameBadge: "Playable 6-Turn Survival Game · ~1 min",
      heroTitle: "Can your family survive 72 winter hours after a quake?",
      heroSub: "Detached home · 2 adults · 4yo & 1yo · No sign-in required",
      quickStart: "Start Game (Starter Deck)",
      readyToPlayHint: "Start with your selected area & deck",
      areaHeading: "1. Area & Local Shelters",
      areaPlaceholder: "182-0026 or 98109 or Chofu",
      areaLookupBtn: "Lookup",
      areaLookingUp: "Checking…",
      areaPrivacyCue: "Postal code or city only — street numbers stripped locally",
      areaPiiStripped: "Street/unit details stripped before lookup",
      areaRateLimited: "Live quota reached — showing offline preset",
      areaGuestRateLimited:
        "Guest daily AI limit reached (30/day) — sign in or use offline preset",
      sourcePreset: "Offline Preset",
      sourceAgentCore: "AgentCore Live",
      shelterLabel: "Shelter",
      waterLabel: "Water",
      winterLowLabel: "Night low",
      walkMinLabel: "min walk",
      heatLossLabel: "Heat loss",
      riskHigh: "HIGH",
      riskExtreme: "EXTREME",
      riskModerate: "MOD",
      sourcesToggle: "Official sources",
      profileHeading: "2. Household Profile",
      profileFixedBadge: "MVP Fixed",
      profileChips: {
        housing: "Detached House",
        season: "Mid-Winter",
        adults: "2 Adults",
        child4: "4yo",
        child1: "1yo",
        car: "Car: Yes",
      },
      deckHeading: "3. Supply & Strategy Deck",
      deckSub: "Toggle what you actually keep at home",
      fixBannerTitle: "Recommended fixes from your last failure are highlighted",
      applyRecommended: "Add Recommended",
      resetStarter: "Starter Deck",
      missingHighlight: "Fix",
      stocked: "Packed",
      notStocked: "Missing",
      startChallenge: "Start 72h Game",
      cardsSelected: "packed",
    },
    play: {
      hourLabel: "HOUR",
      turnLabel: "Turn",
      resetBtn: "Reset",
      editDeckBtn: "Edit Deck",
      gaugesHeading: "Survival Gauges",
      eventHeading: "Event",
      choosePrompt: "Choose 1 action below to advance 12 hours",
      startBadge: "GAME START · QUAKE HIT",
      startTitle: "72-Hour Survival Started — Turn 1 of 6",
      startSub:
        "A winter quake cut power & water in {area}. Pick 1 response below to advance 12h.",
      inProgressBadge: "SURVIVAL IN PROGRESS",
      turnHeading: "Turn {turn} of {total} — {phase}",
      endedFailedBadge: "SIMULATION ENDED",
      endedVictoryBadge: "MISSION COMPLETE",
      deckCountLabel: "Deck",
      forecastNote: "Includes 12h baseline drain + choice effect",
      willFailBadge: "Fails: {gauge} → 0%",
      previewBadge: "Preview: Choice {choice}",
      previewFailSuffix: "Fails",
      requiresCard: "Needs",
      lockedTag: "Not in deck",
      turnHistory: "Log",
      phase: {
        0: "Quake & Dusk",
        1: "Night 1",
        2: "Sanitation Crunch",
        3: "Water Run",
        4: "Night 2",
        5: "Relief Stretch",
      },
      turn: {
        0: {
          title: "Power & Water Out at Dusk",
          prompt: "Aftershocks rattle the house. 1yo needs warm milk and 4yo wants dinner.",
          choiceA: "Boil water & warm soup on cassette stove",
          choiceB: "Eat cold dry snacks in the dark",
          choiceC: "Heat water using electric kettle on battery",
          tagA: "Warm meal",
          tagB: "No stove",
          tagC: "Heavy drain",
        },
        1: {
          title: "First Freezing Night",
          prompt: "Indoor temp drops near {temp}°C. Floor feels icy; 1yo wakes crying.",
          choiceA: "Gather family in 1-room tent + foil blankets",
          choiceB: "Layer normal comforters in the living room",
          choiceC: "Walk to {shelter} ({walk} min) in the cold",
          tagA: "Insulated",
          tagB: "Heat loss",
          tagC: "Cold trek",
        },
        2: {
          title: "Flush Toilets Dead",
          prompt: "Pipes are shut. 1yo needs a diaper change and 4yo needs the toilet in the dark.",
          choiceA: "Use portable toilets + odor-seal bags",
          choiceB: "Improvise with trash bags & newspaper",
          choiceC: "Walk with 4yo & 1yo to {shelter} toilets",
          tagA: "Hygienic",
          tagB: "Depleted fast",
          tagC: "Exposed",
        },
        3: {
          title: "Emergency Water Truck Opens",
          prompt: "Refill opens at {water} ({walk} min walk). Carrying 1yo + jugs is tough.",
          choiceA: "Coordinate run with Neighbor Buddy",
          choiceB: "Carry 1yo & guide 4yo to fetch water alone",
          choiceC: "Stay indoors and ration remaining water",
          tagA: "Buddy assist",
          tagB: "Exhausting",
          tagC: "Low water",
        },
        4: {
          title: "Second Night & Battery Warning",
          prompt: "Phones hit 20%. Night drops to {temp}°C. Need light & warmth safely.",
          choiceA: "Daytime car charge (vented) + sleep in tent",
          choiceB: "Run car heater overnight in driveway",
          choiceC: "Turn off phones & endure the dark cold",
          tagA: "CO-safe",
          tagB: "CO / fuel risk",
          tagC: "No comms",
        },
        5: {
          title: "Final Stretch Until Relief",
          prompt: "4yo is anxious after another tremor. Aid trucks arrive within 12 hours.",
          choiceA: "Picture books, snacks & calm breathing",
          choiceB: "Distract quietly with rationing only",
          choiceC: "Pack up early and line up at {shelter}",
          tagA: "Reassured",
          tagB: "Stress rise",
          tagC: "Crowded cold",
        },
      },
      outcome: {
        failedBadge: "FAILED AT HOUR",
        survivedBadge: "72H SURVIVED",
        rankLabel: "RANK",
        rootCauseLabel: "Root cause",
        recommendedLabel: "Add to fix",
        fixAndRetry: "Fix Missing Items & Retry",
        goToPlan: "Open Real Plan & Printable Card",
        retrySame: "Retry Same Deck",
        savedRunNote: "Run recorded",
        cause: {
          sanitation: "18 toilet uses/day + 7 diapers/day depleted your starter kit after water shutoff.",
          warmth: "Detached home lost heat fast overnight without a 1-room tent, foil blankets, and stove.",
          water: "Drinking, formula, and meals exhausted stored water without stove/buddy refill.",
          power: "Heating or lighting drains depleted batteries before relief arrived.",
          calm: "Darkness, cold, and tremors overwhelmed the 4yo & 1yo without comfort supplies.",
        },
      },
    },
    plan: {
      title: "Real-World 72-Hour Plan",
      noWinBadge: "Recommended Blueprint",
      savePlanBtn: "Save Plan",
      savingBtn: "Saving…",
      savedBadge: "Saved",
      signInToSave: "Sign In to Save",
      shoppingHeading: "1. Shopping Gap List",
      shoppingSub: "Starter → Winning loadout diff",
      shoppingEmpty: "All recommended items are already packed.",
      shareHeading: "2. Neighbor Buddy Share Link",
      sharedLabel: "Public via token only",
      neverSharedLabel: "Never exposed (RLS)",
      sharedItems: ["Area & shelter", "Water station", "Buddy role", "Checklist"],
      neverSharedItems: ["Private notes", "Email", "Account ID", "Local card memos"],
      buddyRoleLabel: "Buddy cooperative role",
      buddyRoleDefault: "Water-station run & spare diapers check-in",
      privateNotesLabel: "Private family notes (owner-only)",
      privateNotesPlaceholder: "Keep spare key hint or reminder private in Postgres",
      generateShareBtn: "Generate Share Link",
      copyShareBtn: "Copy Link",
      copiedBadge: "Copied",
      revokeShareBtn: "Revoke Link",
      openShareBtn: "Open View",
      shareActiveBadge: "Link Active",
      shareDisabledBadge: "Link Off",
      printHeading: "3. Printable Refrigerator Card",
      zeroServerBadge: "0 bytes sent to server — browser only",
      localStreetLabel: "Home memo / landmark (local only)",
      localStreetPlaceholder: "Never transmitted",
      localPhoneLabel: "Emergency phone (local only)",
      localPhonePlaceholder: "090-XXXX-XXXX / 206-555-0100",
      localAllergiesLabel: "Allergies / meds (local only)",
      localAllergiesPlaceholder: "e.g., 1yo egg allergy",
      printBtn: "Print / Save PDF Card",
      cardTitle: "SURVIVE72 — FAMILY EMERGENCY CARD",
      cardSubtitle: "72-Hour Winter Quake Plan · Detached Home · 2 Adults, 4yo, 1yo",
      cardLocalOnlyTag: "Printed locally · Zero PII on server",
      cardShelter: "Meeting Shelter",
      cardWater: "Water Station",
      cardChecklist: "Essential 72h Kit",
      cardBuddyRole: "Neighbor Buddy Role",
      cardContacts: "Local-Only Contacts & Notes",
      cardFooter: "Generated offline in browser with Survive72",
    },
    share: {
      badge: "RLS-Protected Buddy View",
      title: "Shared Emergency Meeting Plan",
      shelterLabel: "Meeting Shelter",
      waterLabel: "Water Station",
      winterLabel: "Winter Low",
      walkLabel: "min walk",
      buddyRoleLabel: "Buddy Role",
      checklistLabel: "Shared Supplies Checklist",
      updatedLabel: "Updated",
      privacyNote: "Only non-PII meeting & supply fields are returned via Postgres RPC.",
      notFoundTitle: "Share link unavailable",
      notFoundDesc: "This link may be invalid or revoked by the household owner.",
      backHome: "Back to Survive72",
      loading: "Loading shared plan…",
    },
    auth: {
      signInTitle: "Sign in to save your plan",
      signUpTitle: "Create a free account",
      tabSignIn: "Sign In",
      tabSignUp: "Sign Up",
      nameLabel: "Name",
      emailLabel: "Email",
      passwordLabel: "Password (min 8 chars)",
      submitSignIn: "Sign In",
      submitSignUp: "Create Account",
      submitting: "Working…",
      guestNote: "Play & print work without an account. Sign in only to save & share.",
      errors: {
        invalidCreds: "Incorrect email or password.",
        passwordShort: "Password must be at least 8 characters.",
        userExists: "An account with this email already exists.",
        unreachable: "Backend unreachable. Start local stack or retry.",
        generic: "Authentication failed. Please try again.",
      },
    },
  },
  ja: {
    appName: "Survive72",
    nav: {
      setup: "1. 編成",
      play: "2. ゲーム",
      plan: "3. 計画",
      guestBadge: "ゲスト",
      signIn: "サインイン",
      signOut: "サインアウト",
    },
    setup: {
      gameBadge: "6ターン制サバイバルゲーム・約1分で体験",
      heroTitle: "真冬の大地震、4歳と1歳をこの戸建てで72時間守れる？",
      heroSub: "戸建て・大人2人・4歳＆1歳・ログイン不要で即体験",
      quickStart: "今すぐゲーム開始（初期備蓄）",
      readyToPlayHint: "選択中のエリア・備蓄で開始",
      areaHeading: "1. エリア＆最寄り避難所",
      areaPlaceholder: "182-0026 / 調布 / 98109",
      areaLookupBtn: "取得",
      areaLookingUp: "取得中…",
      areaPrivacyCue: "郵便番号・市区町村のみ（番地は送信前に自動除去）",
      areaPiiStripped: "番地・建物番号を送信前に自動除去しました",
      areaRateLimited: "上限到達のためオフラインプリセットを表示",
      areaGuestRateLimited:
        "未ログインのAI利用上限（1日30回）に到達 — ログインまたはオフライン標準で続行",
      sourcePreset: "オフライン標準",
      sourceAgentCore: "AgentCore 実検索",
      shelterLabel: "避難所",
      waterLabel: "給水拠点",
      winterLowLabel: "夜間最低",
      walkMinLabel: "分目安",
      heatLossLabel: "冷えリスク",
      riskHigh: "高",
      riskExtreme: "極高",
      riskModerate: "中",
      sourcesToggle: "公式出典",
      profileHeading: "2. 家庭プロファイル",
      profileFixedBadge: "MVP固定",
      profileChips: {
        housing: "戸建て",
        season: "真冬",
        adults: "大人2人",
        child4: "4歳",
        child1: "1歳",
        car: "車あり",
      },
      deckHeading: "3. 備蓄＆戦略デッキ",
      deckSub: "今、実際に家にあるものをオンにする",
      fixBannerTitle: "前回の失敗原因に対応する補強カードを強調しています",
      applyRecommended: "推奨をすべて追加",
      resetStarter: "初期備蓄に戻す",
      missingHighlight: "補強",
      stocked: "あり",
      notStocked: "不足",
      startChallenge: "この編成でゲーム開始",
      cardsSelected: "件選択",
    },
    play: {
      hourLabel: "経過",
      turnLabel: "ターン",
      resetBtn: "リセット",
      editDeckBtn: "編成へ",
      gaugesHeading: "生存ゲージ",
      eventHeading: "イベント",
      choosePrompt: "下の行動を1つ選んで12時間進める",
      startBadge: "ゲーム開始 · 地震発生",
      startTitle: "72時間サバイバル開始 — ターン 1 / 6",
      startSub:
        "{area}で真冬の大地震が発生し停電・断水。下の行動を1つ選ぶと12時間進みます。",
      inProgressBadge: "サバイバル進行中",
      turnHeading: "ターン {turn} / {total} — {phase}",
      endedFailedBadge: "シミュレーション終了",
      endedVictoryBadge: "72時間サバイバル達成",
      deckCountLabel: "備蓄",
      forecastNote: "※ 12時間の基本消費＋選択効果の合算予想値",
      willFailBadge: "失敗警告: {gauge} → 0%",
      previewBadge: "予想プレビュー：選択肢 {choice}",
      previewFailSuffix: "失敗",
      requiresCard: "必要",
      lockedTag: "未装備",
      turnHistory: "履歴",
      phase: {
        0: "発災と夕暮れ",
        1: "1日目の深夜",
        2: "トイレ・おむつ危機",
        3: "給水往復",
        4: "2日目の夜",
        5: "支援到達まで",
      },
      turn: {
        0: {
          title: "停電・断水の夕暮れ",
          prompt: "余震が続く中、1歳のミルクと4歳の夕食が必要。",
          choiceA: "カセットコンロでお湯を沸かし温かい食事",
          choiceB: "暗い中で乾き物をそのまま食べる",
          choiceC: "バッテリーで電気ケトルを使う",
          tagA: "温かい食事",
          tagB: "コンロなし",
          tagC: "電池大消費",
        },
        1: {
          title: "真冬1日目の深夜",
          prompt: "室温が {temp}℃ 付近まで急冷。床が冷たく1歳が夜泣き。",
          choiceA: "1室テント＋アルミシートで熱を集める",
          choiceB: "リビングで普段の布団だけ重ねる",
          choiceC: "寒さの中 {shelter}（徒歩{walk}分）へ移動",
          tagA: "断熱維持",
          tagB: "急冷ロス",
          tagC: "夜間移動",
        },
        2: {
          title: "水洗トイレ停止",
          prompt: "断水。暗い中で1歳のおむつ替えと4歳のトイレが同時に発生。",
          choiceA: "簡易トイレ＋防臭袋で衛生的に対応",
          choiceB: "ゴミ袋と新聞紙で応急対応",
          choiceC: "子ども2人を連れて {shelter} へ徒歩移動",
          tagA: "衛生維持",
          tagB: "急速消耗",
          tagC: "冷え＆疲労",
        },
        3: {
          title: "応急給水が開始",
          prompt: "{water}（徒歩{walk}分）が開設。1歳抱っこで運搬は過酷。",
          choiceA: "近隣バディと分担して給水＆おむつ確認",
          choiceB: "1歳を抱き4歳と徒歩で単独往復",
          choiceC: "外出せず残りの水を節約する",
          tagA: "バディ連携",
          tagB: "体力消耗",
          tagC: "水不足",
        },
        4: {
          title: "2日目の夜と電池低下",
          prompt: "スマホ残量20%、外気 {temp}℃。明かりと暖かさの確保が必要。",
          choiceA: "日中に換気下で車充電＋夜は1室テント",
          choiceB: "一晩中、車の暖房に頼る",
          choiceC: "電源を切り暗闇と寒さに耐える",
          tagA: "CO安全",
          tagB: "CO・燃料リスク",
          tagC: "通信途絶",
        },
        5: {
          title: "支援到達までの踏ん張り",
          prompt: "余震に4歳が不安。支援トラック到着まであと12時間。",
          choiceA: "絵本・おやつ・安心する声かけで維持",
          choiceB: "節約のみ続けて静かに耐える",
          choiceC: "早めに荷物をまとめ {shelter} へ並ぶ",
          tagA: "安心回復",
          tagB: "不安増大",
          tagC: "混雑と冷え",
        },
      },
      outcome: {
        failedBadge: "時間目で失敗",
        survivedBadge: "72時間クリア",
        rankLabel: "ランク",
        rootCauseLabel: "原因",
        recommendedLabel: "追加すべき備蓄",
        fixAndRetry: "不足アイテムを補強してリトライ",
        goToPlan: "現実の防災計画＆印刷カードを開く",
        retrySame: "同じ編成でやり直す",
        savedRunNote: "記録済み",
        cause: {
          sanitation: "断水時の1日約18回トイレ＋おむつ7枚で初期備蓄が枯渇。",
          warmth: "戸建ての夜間急冷に1室テント・防寒シート・コンロが不足。",
          water: "飲料・ミルク・調理の水がコンロ／給水連携なしで枯渇。",
          power: "照明・加熱でバッテリーが支援前に枯渇。",
          calm: "暗さ・寒さ・余震で安心セットなしの子どもが限界に。",
        },
      },
    },
    plan: {
      title: "現実の72時間クリア計画",
      noWinBadge: "推奨ブループリント",
      savePlanBtn: "計画を保存",
      savingBtn: "保存中…",
      savedBadge: "保存済み",
      signInToSave: "サインインして保存",
      shoppingHeading: "1. 不足品・買い物リスト",
      shoppingSub: "初回編成 → クリア編成の差分",
      shoppingEmpty: "推奨アイテムはすべて揃っています。",
      shareHeading: "2. 近隣バディ共有リンク",
      sharedLabel: "トークンで公開される項目のみ",
      neverSharedLabel: "絶対に非公開（RLS保護）",
      sharedItems: ["エリア・避難所", "給水拠点", "バディ役割", "チェックリスト"],
      neverSharedItems: ["家庭内メモ", "メール", "ユーザーID", "印刷カード入力"],
      buddyRoleLabel: "近隣バディの協力役割",
      buddyRoleDefault: "給水拠点の往復・予備おむつ見守り",
      privateNotesLabel: "家庭内メモ（本人のみ閲覧可）",
      privateNotesPlaceholder: "スペアキー場所や備忘録（Postgresで厳格保護）",
      generateShareBtn: "共有リンクを発行",
      copyShareBtn: "リンクをコピー",
      copiedBadge: "コピー済み",
      revokeShareBtn: "リンクを無効化",
      openShareBtn: "共有画面を開く",
      shareActiveBadge: "共有中",
      shareDisabledBadge: "無効",
      printHeading: "3. 冷蔵庫用オフライン印刷カード",
      zeroServerBadge: "サーバー送信 0 バイト — ブラウザ内合成",
      localStreetLabel: "自宅メモ・目印（ローカル専用）",
      localStreetPlaceholder: "サーバーへは送信されません",
      localPhoneLabel: "緊急連絡先（ローカル専用）",
      localPhonePlaceholder: "090-XXXX-XXXX",
      localAllergiesLabel: "アレルギー・持病（ローカル専用）",
      localAllergiesPlaceholder: "例：1歳 卵アレルギー",
      printBtn: "1枚の防災カードを印刷 / PDF保存",
      cardTitle: "SURVIVE72 — 家族の防災カード",
      cardSubtitle: "真冬地震 72時間在宅避難プラン｜戸建て・大人2・4歳・1歳",
      cardLocalOnlyTag: "ブラウザ内合成｜サーバーに個人情報なし",
      cardShelter: "集合・指定避難所",
      cardWater: "応急給水拠点",
      cardChecklist: "72時間必須チェック",
      cardBuddyRole: "近隣バディ役割",
      cardContacts: "ローカル専用メモ・連絡先",
      cardFooter: "Survive72 でブラウザ内生成（個人情報ゼロ送信）",
    },
    share: {
      badge: "RLS保護 バディ共有ビュー",
      title: "共有された集合・防災プラン",
      shelterLabel: "集合避難所",
      waterLabel: "給水拠点",
      winterLabel: "冬季最低気温",
      walkLabel: "分目安",
      buddyRoleLabel: "バディ役割",
      checklistLabel: "共有チェックリスト",
      updatedLabel: "更新日時",
      privacyNote: "Postgres RPC により公開可能な集合・備蓄項目のみ返却されています。",
      notFoundTitle: "共有リンクは利用できません",
      notFoundDesc: "無効なURLか、作成者により共有が停止されています。",
      backHome: "Survive72 へ戻る",
      loading: "共有プランを読み込み中…",
    },
    auth: {
      signInTitle: "サインインして計画を保存",
      signUpTitle: "無料アカウントを作成",
      tabSignIn: "サインイン",
      tabSignUp: "新規登録",
      nameLabel: "お名前",
      emailLabel: "メールアドレス",
      passwordLabel: "パスワード（8文字以上）",
      submitSignIn: "サインイン",
      submitSignUp: "アカウント作成",
      submitting: "処理中…",
      guestNote: "プレイと印刷はログイン不要です。保存・バディ共有のみ登録が必要です。",
      errors: {
        invalidCreds: "メールまたはパスワードが正しくありません。",
        passwordShort: "パスワードは8文字以上で入力してください。",
        userExists: "このメールアドレスは既に登録されています。",
        unreachable: "バックエンドに接続できません。ローカルスタックを確認してください。",
        generic: "認証に失敗しました。もう一度お試しください。",
      },
    },
  },
};

export function interpolate(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}
