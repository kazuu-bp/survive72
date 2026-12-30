import type { GaugeKey, Locale } from "./types";

export const GAUGE_LABELS: Record<Locale, Record<GaugeKey, string>> = {
  en: {
    warmth: "Warmth",
    water: "Water",
    sanitation: "Sanitation",
    power: "Power",
    calm: "Calm",
  },
  ja: {
    warmth: "暖かさ",
    water: "水・食料",
    sanitation: "衛生",
    power: "電力",
    calm: "安心",
  },
};

export interface Dictionary {
  appName: string;
  openInMaps: string;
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
    quickStart: string;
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
    scenarioLabel: string;
    targetDurationLabel: string;
    officialFactsToggle: string;
    officialSourcesLabel: string;
    autoMatchedBadge: string;
    manualOverrideBadge: string;
    profileHeading: string;
    profileChips: {
      housing: string;
      season: string;
      adults: string;
      child4: string;
      child1: string;
      car: string;
    };
    deckHeading: string;
    fixBannerTitle: string;
    applyRecommended: string;
    resetStarter: string;
    missingHighlight: string;
    startChallenge: string;
  };
  play: {
    hourLabel: string;
    turnLabel: string;
    resetBtn: string;
    editDeckBtn: string;
    gaugesHeading: string;
    startBadge: string;
    startTitle: string;
    endedFailedBadge: string;
    endedVictoryBadge: string;
    deckCountLabel: string;
    scenarioTargetPrefix: string;
    beyond72hLabel: string;
    officialContextLabel: string;
    willFailBadge: string;
    previewBadge: string;
    previewFailSuffix: string;
    previewLockedSuffix: string;
    gaugeLossLegend: string;
    gaugeGainLegend: string;
    selectHint: string;
    confirmChoiceBtn: string;
    confirmChoiceFailBtn: string;
    confirmChoiceLockedBtn: string;
    fastForwardLabel: string;
    nextBeatBtn: string;
    toNextTurnBtn: string;
    toResultBtn: string;
    skipBlockBtn: string;
    hourAfterFormat: string;
    timelineCategories: Record<
      "tsunami" | "quake" | "infra" | "weather" | "home" | "relief",
      string
    >;
    requiresCard: string;
    turnHistory: string;
    locationHome: string;
    locationShelter: string;
    movesToShelterTag: string;
    returnsHomeTag: string;
    phase: Record<number, string>;
    turn: Record<
      number,
      {
        title: string;
        prompt: string;
        choiceA: string;
        choiceB: string;
        choiceC: string;
      }
    >;
    shelterTurn: Record<
      number,
      {
        title: string;
        prompt: string;
        choiceA: string;
        choiceB: string;
        choiceC: string;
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
    scenarioBannerLabel: string;
    scalingNotePrefix: string;
    cardScenarioLabel: string;
    savePlanBtn: string;
    savingBtn: string;
    savedBadge: string;
    signInToSave: string;
    shoppingHeading: string;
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
    openInMaps: "Google Maps",
    nav: {
      setup: "1. Setup",
      play: "2. Play",
      plan: "3. Plan",
      guestBadge: "Guest",
      signIn: "Sign In",
      signOut: "Sign Out",
    },
    setup: {
      gameBadge: "6 Turns · No sign-in",
      heroTitle: "Survive 72 winter hours after a quake?",
      quickStart: "Quick Play",
      areaHeading: "1. Area",
      areaPlaceholder: "182-0026 / Chofu",
      areaLookupBtn: "Search",
      areaLookingUp: "…",
      areaPrivacyCue: "No street numbers",
      areaPiiStripped: "Street details stripped",
      areaRateLimited: "Quota reached · Preset",
      areaGuestRateLimited: "Daily guest limit (30) · Sign in or use preset",
      sourcePreset: "Preset",
      sourceAgentCore: "Live",
      shelterLabel: "Shelter",
      waterLabel: "Water",
      winterLowLabel: "Low",
      walkMinLabel: "min",
      heatLossLabel: "Cold risk",
      riskHigh: "HIGH",
      riskExtreme: "EXTREME",
      riskModerate: "MOD",
      sourcesToggle: "Sources",
      scenarioLabel: "Scenario",
      targetDurationLabel: "Target",
      officialFactsToggle: "Official figures",
      officialSourcesLabel: "Gov sources",
      autoMatchedBadge: "Auto",
      manualOverrideBadge: "Manual",
      profileHeading: "2. Family",
      profileChips: {
        housing: "House",
        season: "Winter",
        adults: "2 Adults",
        child4: "4yo",
        child1: "1yo",
        car: "Car",
      },
      deckHeading: "3. Supplies",
      fixBannerTitle: "Missing items highlighted",
      applyRecommended: "Select All",
      resetStarter: "Starter",
      missingHighlight: "Fix",
      startChallenge: "Start Game",
    },
    play: {
      hourLabel: "H",
      turnLabel: "Turn",
      resetBtn: "Reset",
      editDeckBtn: "Deck",
      gaugesHeading: "Survival Gauges",
      startBadge: "QUAKE HIT",
      startTitle: "72h Survival Start",
      endedFailedBadge: "GAME OVER",
      endedVictoryBadge: "CLEARED",
      deckCountLabel: "Kit",
      scenarioTargetPrefix: "Goal",
      beyond72hLabel: "Beyond 72h",
      officialContextLabel: "Official context",
      willFailBadge: "Depletes {gauge}",
      previewBadge: "Choice {choice}",
      previewFailSuffix: "Depleted",
      previewLockedSuffix: "If equipped: {card}",
      gaugeLossLegend: "Drop",
      gaugeGainLegend: "Gain",
      selectHint: "Select a choice to preview gauge drop",
      confirmChoiceBtn: "Proceed with Choice {choice}",
      confirmChoiceFailBtn: "Proceed with {choice} ({gauge} depletes)",
      confirmChoiceLockedBtn: "Locked · Needs {card}",
      fastForwardLabel: "FF",
      nextBeatBtn: "Next (+{hours}h)",
      toNextTurnBtn: "Next Decision",
      toResultBtn: "See Result",
      skipBlockBtn: "Skip",
      hourAfterFormat: "+{hour}h",
      timelineCategories: {
        tsunami: "TSUNAMI",
        quake: "QUAKE",
        infra: "INFRA",
        weather: "COLD",
        home: "HOME",
        relief: "RELIEF",
      },
      requiresCard: "Needs",
      turnHistory: "Log",
      locationHome: "Home",
      locationShelter: "At Shelter",
      movesToShelterTag: "→ Move to Shelter",
      returnsHomeTag: "→ Return Home",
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
          title: "Power & Water Out",
          prompt: "Aftershocks hit. 1yo needs milk; 4yo needs dinner.",
          choiceA: "Cassette stove: warm meal",
          choiceB: "Cold snacks in the dark",
          choiceC: "Electric kettle on battery",
        },
        1: {
          title: "Freezing Night 1",
          prompt: "Drops to {temp}°C. 1yo wakes crying.",
          choiceA: "1-room tent + foil blankets",
          choiceB: "Normal comforters",
          choiceC: "Evacuate on foot to {shelter} ({walk}m)",
        },
        2: {
          title: "No Flush Toilets",
          prompt: "Pipes shut. Diapers & 4yo toilet.",
          choiceA: "Portable toilets + odor bags",
          choiceB: "Trash bags & newspaper",
          choiceC: "Evacuate to {shelter} for toilets ({walk}m)",
        },
        3: {
          title: "Water Truck Opens",
          prompt: "{water} ({walk}m walk) with 4yo & 1yo.",
          choiceA: "Split run with Neighbor Buddy",
          choiceB: "Fetch water alone with kids",
          choiceC: "Stay inside & ration",
        },
        4: {
          title: "Night 2 · Low Battery",
          prompt: "Phones at 20%, {temp}°C outside.",
          choiceA: "Daytime car charge + tent",
          choiceB: "Car heater overnight",
          choiceC: "Phones off in the cold",
        },
        5: {
          title: "Final 12 Hours",
          prompt: "4yo anxious after tremor. Aid arrives soon.",
          choiceA: "Books, snacks & calm talk",
          choiceB: "Endure quietly with rations",
          choiceC: "Line up early at {shelter}",
        },
      },
      shelterTurn: {
        2: {
          title: "Crowded Shelter Toilets",
          prompt: "Long toilet lines at {shelter}. 1yo diaper change in a packed gym.",
          choiceA: "Use packed portable toilets in privacy stall",
          choiceB: "Wait in long shelter toilet lines with kids",
          choiceC: "Walk back home for toilets & kit ({walk}m)",
        },
        3: {
          title: "Shelter Water Rationing",
          prompt: "Strict water limits at {shelter}; huge lines at {water}.",
          choiceA: "Split {water} run & diapers with Neighbor Buddy",
          choiceB: "Keep queuing with kids for limited rations",
          choiceC: "Skip lines & stretch small shelter rations",
        },
        4: {
          title: "Shelter Night 2 · Cold Gym Floor",
          prompt: "Gym floor near {temp}°C. Outlets full; 1yo crying near strangers.",
          choiceA: "Set up 1-room privacy tent + ration power bank",
          choiceB: "Queue for shared gym outlets on thin blankets",
          choiceC: "Wait in freezing hallway to avoid waking others",
        },
        5: {
          title: "Shelter Fatigue Peak (Final 12h)",
          prompt: "Day 3 on gym floor. 4yo begs to go home; aid arrives soon.",
          choiceA: "Build calm corner with packed books & snacks",
          choiceB: "Line up early for supply handouts while kids wait",
          choiceC: "Verify home safety & return home ({walk}m)",
        },
      },
      outcome: {
        failedBadge: "FAILED AT HOUR",
        survivedBadge: "72H SURVIVED",
        rankLabel: "RANK",
        rootCauseLabel: "Cause",
        recommendedLabel: "Add",
        fixAndRetry: "Fix & Retry",
        goToPlan: "Plan & Card",
        retrySame: "Retry",
        savedRunNote: "Saved",
        cause: {
          sanitation: "18 toilet uses/day + 7 diapers/day depleted your kit.",
          warmth: "Night cold outpaced indoor warmth without tent & stove.",
          water: "Drinking, formula & meals exhausted stored water.",
          power: "Battery ran out before relief arrived.",
          calm: "Dark, cold & tremors overwhelmed 4yo & 1yo.",
        },
      },
    },
    plan: {
      title: "72h Plan",
      noWinBadge: "Blueprint",
      scenarioBannerLabel: "Scenario",
      scalingNotePrefix: "Official target",
      cardScenarioLabel: "Scenario",
      savePlanBtn: "Save",
      savingBtn: "Saving…",
      savedBadge: "Saved",
      signInToSave: "Sign In",
      shoppingHeading: "1. Shopping List",
      shoppingEmpty: "All set.",
      shareHeading: "2. Buddy Share",
      sharedLabel: "Shared",
      neverSharedLabel: "Private",
      sharedItems: ["Shelter", "Water", "Role", "Kit"],
      neverSharedItems: ["Notes", "Email", "Card memos"],
      buddyRoleLabel: "Buddy role",
      buddyRoleDefault: "Water-station run & spare diapers check-in",
      privateNotesLabel: "Private notes",
      privateNotesPlaceholder: "Owner only",
      generateShareBtn: "Create Link",
      copyShareBtn: "Copy",
      copiedBadge: "Copied",
      revokeShareBtn: "Revoke",
      openShareBtn: "Open",
      shareActiveBadge: "Active",
      shareDisabledBadge: "Off",
      printHeading: "3. Fridge Card",
      zeroServerBadge: "0B sent · Local only",
      localStreetLabel: "Home memo",
      localStreetPlaceholder: "Local only",
      localPhoneLabel: "Emergency phone",
      localPhonePlaceholder: "090-XXXX-XXXX / 206-555-0100",
      localAllergiesLabel: "Allergies / meds",
      localAllergiesPlaceholder: "e.g., 1yo egg allergy",
      printBtn: "Print / PDF",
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
      badge: "Buddy View",
      title: "Meeting Plan",
      shelterLabel: "Meeting Shelter",
      waterLabel: "Water Station",
      winterLabel: "Winter Low",
      walkLabel: "min",
      buddyRoleLabel: "Buddy Role",
      checklistLabel: "Checklist",
      updatedLabel: "Updated",
      privacyNote: "Public shelter & kit fields only.",
      notFoundTitle: "Link unavailable",
      notFoundDesc: "Invalid or revoked link.",
      backHome: "Back to Survive72",
      loading: "Loading…",
    },
    auth: {
      signInTitle: "Sign In",
      signUpTitle: "Sign Up",
      tabSignIn: "Sign In",
      tabSignUp: "Sign Up",
      nameLabel: "Name",
      emailLabel: "Email",
      passwordLabel: "Password (min 8 chars)",
      submitSignIn: "Sign In",
      submitSignUp: "Create Account",
      submitting: "Working…",
      guestNote: "Play & print need no account.",
      errors: {
        invalidCreds: "Incorrect email or password.",
        passwordShort: "Min 8 characters.",
        userExists: "Email already registered.",
        unreachable: "Backend unreachable.",
        generic: "Authentication failed.",
      },
    },
  },
  ja: {
    appName: "Survive72",
    openInMaps: "Google マップ",
    nav: {
      setup: "1. 編成",
      play: "2. ゲーム",
      plan: "3. 計画",
      guestBadge: "ゲスト",
      signIn: "ログイン",
      signOut: "ログアウト",
    },
    setup: {
      gameBadge: "6ターン · ログイン不要",
      heroTitle: "真冬の地震、72時間守れる？",
      quickStart: "すぐ開始",
      areaHeading: "1. エリア",
      areaPlaceholder: "182-0026 / 調布",
      areaLookupBtn: "検索",
      areaLookingUp: "…",
      areaPrivacyCue: "番地は自動除去",
      areaPiiStripped: "番地を自動除去",
      areaRateLimited: "上限到達 · 標準表示",
      areaGuestRateLimited: "ゲスト上限（30回/日）· ログインまたは標準表示",
      sourcePreset: "標準",
      sourceAgentCore: "実検索",
      shelterLabel: "避難所",
      waterLabel: "給水",
      winterLowLabel: "最低",
      walkMinLabel: "分",
      heatLossLabel: "冷え",
      riskHigh: "高",
      riskExtreme: "極高",
      riskModerate: "中",
      sourcesToggle: "出典",
      scenarioLabel: "想定災害",
      targetDurationLabel: "公式目安",
      officialFactsToggle: "公式被害想定",
      officialSourcesLabel: "政府公式出典",
      autoMatchedBadge: "自動判定",
      manualOverrideBadge: "手動切替",
      profileHeading: "2. 家族構成",
      profileChips: {
        housing: "戸建て",
        season: "真冬",
        adults: "大人2",
        child4: "4歳",
        child1: "1歳",
        car: "車あり",
      },
      deckHeading: "3. 備蓄デッキ",
      fixBannerTitle: "不足アイテムを強調中",
      applyRecommended: "すべてON",
      resetStarter: "初期",
      missingHighlight: "補強",
      startChallenge: "ゲーム開始",
    },
    play: {
      hourLabel: "",
      turnLabel: "ターン",
      resetBtn: "リセット",
      editDeckBtn: "編成",
      gaugesHeading: "生存ゲージ",
      startBadge: "地震発生",
      startTitle: "72時間サバイバル開始",
      endedFailedBadge: "失敗",
      endedVictoryBadge: "クリア",
      deckCountLabel: "備蓄",
      scenarioTargetPrefix: "目安",
      beyond72hLabel: "72時間以降",
      officialContextLabel: "公式想定",
      willFailBadge: "{gauge}枯渇",
      previewBadge: "選択肢 {choice}",
      previewFailSuffix: "枯渇",
      previewLockedSuffix: "所持時目安: {card}",
      gaugeLossLegend: "減少分",
      gaugeGainLegend: "回復",
      selectHint: "選択肢を選ぶと上のゲージ減少分が変化します",
      confirmChoiceBtn: "選択肢 {choice} で進む",
      confirmChoiceFailBtn: "選択肢 {choice} で進む（{gauge}枯渇）",
      confirmChoiceLockedBtn: "選択不可 · 必要: {card}",
      fastForwardLabel: "早送り",
      nextBeatBtn: "確認・次へ（+{hours}h）",
      toNextTurnBtn: "次の判断へ",
      toResultBtn: "結果を見る",
      skipBlockBtn: "スキップ",
      hourAfterFormat: "{hour}時間後",
      timelineCategories: {
        tsunami: "津波警報",
        quake: "余震",
        infra: "インフラ",
        weather: "気温",
        home: "自宅",
        relief: "支援",
      },
      requiresCard: "必要",
      turnHistory: "履歴",
      locationHome: "在宅避難",
      locationShelter: "避難所滞在中",
      movesToShelterTag: "→ 避難所へ移動",
      returnsHomeTag: "→ 自宅へ戻る",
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
          prompt: "余震の中、1歳のミルクと4歳の夕食。",
          choiceA: "カセットコンロで温かい食事",
          choiceB: "暗い中で乾き物のみ",
          choiceC: "電池で電気ケトルを使う",
        },
        1: {
          title: "真冬1日目の夜",
          prompt: "室内{temp}℃付近。1歳が夜泣き。",
          choiceA: "1室テント＋アルミシート",
          choiceB: "普段の布団だけ重ねる",
          choiceC: "{shelter}へ徒歩避難（{walk}分）",
        },
        2: {
          title: "トイレ停止",
          prompt: "断水。おむつ替えと4歳のトイレ。",
          choiceA: "簡易トイレ＋防臭袋",
          choiceB: "ゴミ袋と新聞紙で代用",
          choiceC: "{shelter}へ避難して仮設トイレを使う（{walk}分）",
        },
        3: {
          title: "応急給水が開始",
          prompt: "{water}（徒歩{walk}分）。",
          choiceA: "近隣バディと分担給水",
          choiceB: "子ども連れで単独往復",
          choiceC: "残りの水を節約",
        },
        4: {
          title: "2日目の夜・電池低下",
          prompt: "スマホ20%、外気{temp}℃。",
          choiceA: "日中車充電＋夜はテント",
          choiceB: "一晩中、車の暖房",
          choiceC: "電源オフで我慢",
        },
        5: {
          title: "支援まであと12時間",
          prompt: "余震に4歳が不安。",
          choiceA: "絵本・おやつで安心させる",
          choiceB: "静かに耐える",
          choiceC: "{shelter}へ早めに並ぶ",
        },
      },
      shelterTurn: {
        2: {
          title: "避難所のトイレ長蛇の列",
          prompt: "{shelter}は仮設トイレ不足で長蛇の列。1歳のおむつ替えも人目が気になる。",
          choiceA: "持参の簡易トイレ＋防臭袋で個室対応",
          choiceB: "子ども2人と仮設トイレの列に並び続ける",
          choiceC: "自宅へ一時帰宅してトイレ・備蓄を取りに行く（{walk}分）",
        },
        3: {
          title: "避難所の配給水・おむつ不足",
          prompt: "{shelter}の配給は1人少量制限。{water}の給水車も大行列。",
          choiceA: "近隣バディと連携し{water}で分担給水・おむつ補充",
          choiceB: "避難所の配給列に子ども連れで並び続ける",
          choiceC: "列を諦め配給の少量のみで我慢する",
        },
        4: {
          title: "避難所2日目の夜・体育館の底冷え",
          prompt: "体育館は{temp}℃級の底冷え。電源は満員、1歳の夜泣きに周囲の視線。",
          choiceA: "持参テントで仕切り＋バッテリー節約運用",
          choiceB: "共有コンセントに並び毛布だけで夜を明かす",
          choiceC: "夜泣きを避け寒い廊下・玄関で過ごす",
        },
        5: {
          title: "避難所生活の疲労ピーク（残り12時間）",
          prompt: "雑魚寝3日目。4歳が「おうちに帰りたい」と限界寸前。物資到着は間近。",
          choiceA: "持参の絵本・おやつで隅に安心スペースを作る",
          choiceB: "物資配給の列に早朝から並び子どもに我慢してもらう",
          choiceC: "自宅の安全を確認し在宅避難へ戻る（{walk}分）",
        },
      },
      outcome: {
        failedBadge: "時間目で失敗",
        survivedBadge: "72時間クリア",
        rankLabel: "RANK",
        rootCauseLabel: "原因",
        recommendedLabel: "補強",
        fixAndRetry: "補強してリトライ",
        goToPlan: "計画・カードへ",
        retrySame: "やり直す",
        savedRunNote: "保存済",
        cause: {
          sanitation: "1日約18回トイレ＋おむつ7枚で枯渇。",
          warmth: "夜間の急冷にテント・コンロが不足。",
          water: "飲料・ミルク・調理の水が枯渇。",
          power: "支援到着前に電池が枯渇。",
          calm: "暗さ・寒さ・余震で子どもが限界に。",
        },
      },
    },
    plan: {
      title: "72時間防災計画",
      noWinBadge: "推奨",
      scenarioBannerLabel: "想定災害",
      scalingNotePrefix: "公式目安",
      cardScenarioLabel: "想定災害",
      savePlanBtn: "保存",
      savingBtn: "保存中…",
      savedBadge: "保存済",
      signInToSave: "ログインして保存",
      shoppingHeading: "1. 買い足し",
      shoppingEmpty: "すべて揃っています。",
      shareHeading: "2. バディ共有",
      sharedLabel: "公開",
      neverSharedLabel: "非公開",
      sharedItems: ["避難所", "給水", "役割", "リスト"],
      neverSharedItems: ["メモ", "メール", "印刷入力"],
      buddyRoleLabel: "バディ役割",
      buddyRoleDefault: "給水拠点の往復・予備おむつ見守り",
      privateNotesLabel: "非公開メモ",
      privateNotesPlaceholder: "本人のみ表示",
      generateShareBtn: "リンク発行",
      copyShareBtn: "コピー",
      copiedBadge: "コピー済",
      revokeShareBtn: "無効化",
      openShareBtn: "開く",
      shareActiveBadge: "共有中",
      shareDisabledBadge: "無効",
      printHeading: "3. 冷蔵庫カード",
      zeroServerBadge: "送信 0B・端末内のみ",
      localStreetLabel: "自宅メモ",
      localStreetPlaceholder: "送信されません",
      localPhoneLabel: "緊急連絡先",
      localPhonePlaceholder: "090-XXXX-XXXX",
      localAllergiesLabel: "アレルギー・持病",
      localAllergiesPlaceholder: "例：1歳 卵アレルギー",
      printBtn: "印刷 / PDF",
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
      badge: "バディ共有",
      title: "集合・防災プラン",
      shelterLabel: "集合避難所",
      waterLabel: "給水拠点",
      winterLabel: "冬季最低気温",
      walkLabel: "分",
      buddyRoleLabel: "バディ役割",
      checklistLabel: "チェックリスト",
      updatedLabel: "更新日時",
      privacyNote: "公開項目のみ表示しています。",
      notFoundTitle: "リンクは無効です",
      notFoundDesc: "無効または停止されたリンクです。",
      backHome: "Survive72 へ戻る",
      loading: "読み込み中…",
    },
    auth: {
      signInTitle: "ログイン",
      signUpTitle: "新規登録",
      tabSignIn: "ログイン",
      tabSignUp: "新規登録",
      nameLabel: "お名前",
      emailLabel: "メールアドレス",
      passwordLabel: "パスワード（8文字以上）",
      submitSignIn: "ログイン",
      submitSignUp: "アカウント作成",
      submitting: "処理中…",
      guestNote: "プレイ・印刷はログイン不要",
      errors: {
        invalidCreds: "メールまたはパスワードが違います。",
        passwordShort: "8文字以上で入力してください。",
        userExists: "登録済みのメールアドレスです。",
        unreachable: "接続できません。",
        generic: "認証に失敗しました。",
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
