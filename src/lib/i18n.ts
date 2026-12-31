import type { CitationLink, GaugeKey, Locale } from "./types";

export const GAUGE_LABELS: Record<Locale, Record<GaugeKey, string>> = {
  en: {
    warmth: "Warmth",
    water: "Water & Food",
    sanitation: "Sanitation",
    power: "Power",
  },
  ja: {
    warmth: "暖かさ",
    water: "水・食料",
    sanitation: "衛生",
    power: "電力",
  },
};

export interface TurnCopy {
  title: string;
  prompt: string;
  choiceA: string;
  choiceB: string;
  choiceC: string;
  noteA?: string;
  warningB?: string;
  warningC?: string;
}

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
    heroTitle: string;
    quickStart: string;
    areaHeading: string;
    areaPlaceholder: string;
    areaLookupBtn: string;
    areaLookingUp: string;
    areaPrivacyCue: string;
    areaPiiStripped: string;
    areaSearchingOverlay: string;
    presetSelectTitle: string;
    presetSelectBody: string;
    rateLimitTitle: string;
    rateLimitGuestBody: string;
    rateLimitUserBody: string;
    rateLimitGlobalBody: string;
    rateLimitSignInBtn: string;
    rateLimitPresetHint: string;
    sourcePreset: string;
    sourceAgentCore: string;
    sourceRefreshing: string;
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
    regionJapan: string;
    regionUs: string;
    targetDurationLabel: string;
    officialFactsToggle: string;
    officialSourcesLabel: string;
    autoMatchedBadge: string;
    manualOverrideBadge: string;
    profileHeading: string;
    profileFocusNote: string;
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
    scenarioTargetPrefix: string;
    beyond72hLabel: string;
    officialContextLabel: string;
    willFailBadge: string;
    depletedLabel: string;
    previewBadge: string;
    previewFailSuffix: string;
    previewLockedSuffix: string;
    gaugeLossLegend: string;
    gaugeGainLegend: string;
    selectHint: string;
    confirmChoiceBtn: string;
    confirmChoiceFailBtn: string;
    confirmChoiceLockedBtn: string;
    fastForwardOn: string;
    fastForwardOff: string;
    fastForwardHint: string;
    nextBeatBtn: string;
    toNextTurnBtn: string;
    toResultBtn: string;
    skipBlockBtn: string;
    hourAfterFormat: string;
    timelineCategories: Record<
      "tsunami" | "quake" | "infra" | "weather" | "home" | "shelter" | "relief",
      string
    >;
    requiresCard: string;
    turnHistory: string;
    locationHome: string;
    locationShelter: string;
    movesToShelterTag: string;
    returnsHomeTag: string;
    phase: Record<number, string>;
    shelterPhase: Partial<Record<number, string>>;
    turn: Record<number, TurnCopy>;
    shelterTurn: Record<number, TurnCopy>;
    outcome: {
      failedBadge: string;
      survivedBadge: string;
      rankLabel: string;
      rootCauseLabel: string;
      recommendedLabel: string;
      missingImpactHeading: string;
      readyForPlanNote: string;
      fixAndRetry: string;
      goToPlan: string;
      goToPlanDirect: string;
      retrySame: string;
      savedRunNote: string;
      familyNoteLabel: string;
      familyNote: {
        homeStrong: string;
        homeTight: string;
        shelterWin: string;
        failed: string;
      };
      cause: Record<GaugeKey, string>;
      shelterCause: Record<GaugeKey, string>;
    };
  };
  plan: {
    title: string;
    noWinBadge: string;
    rankBadge: string;
    scenarioBannerLabel: string;
    scalingNotePrefix: string;
    cardScenarioLabel: string;
    savePlanBtn: string;
    savingBtn: string;
    savedBadge: string;
    saveFailed: string;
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
    demoShareBtn: string;
    demoModalTitle: string;
    demoBanner: string;
    demoBlockedTitle: string;
    demoBlockedNotes: string;
    demoBlockedAccount: string;
    demoBlockedLocal: string;
    demoRedactedTag: string;
    demoCloseBtn: string;
    printHeading: string;
    zeroServerBadge: string;
    localMeetingPlaceLabel: string;
    localMeetingPlacePlaceholder: string;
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
    closeLabel: string;
    errors: {
      invalidCreds: string;
      passwordShort: string;
      userExists: string;
      unreachable: string;
      generic: string;
    };
  };
  footer: {
    disclaimer: string;
    privacy: string;
    githubLabel: string;
    licenseLabel: string;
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
      heroTitle: "Survive 72 winter hours after a quake?",
      quickStart: "Quick Play",
      areaHeading: "1. Area",
      areaPlaceholder: "182-0026 / Chofu",
      areaLookupBtn: "Search",
      areaLookingUp: "…",
      areaPrivacyCue: "No street numbers",
      areaPiiStripped: "Street details stripped",
      areaSearchingOverlay: "Searching shelters & water stations…",
      presetSelectTitle: "Couldn't confirm shelters for this area",
      presetSelectBody:
        "Pick one of the preset areas above, or try a different city name or postal code.",
      rateLimitTitle: "Today's search limit has been reached",
      rateLimitGuestBody:
        "Without sign-in, live search is limited to 10 per device and 30 for all guests per day. Sign in to keep searching (up to 30 per day).",
      rateLimitUserBody:
        "You've used all 30 searches for today. The limit resets at 00:00 UTC.",
      rateLimitGlobalBody:
        "Live search is paused for today because the service-wide limit was reached. Please try again tomorrow (resets 00:00 UTC).",
      rateLimitSignInBtn: "Sign in to keep searching",
      rateLimitPresetHint: "You can still play now by picking a preset area above.",
      sourcePreset: "Preset",
      sourceAgentCore: "Live",
      sourceRefreshing: "Updating…",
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
      regionJapan: "Japan",
      regionUs: "US",
      targetDurationLabel: "Target",
      officialFactsToggle: "Official figures",
      officialSourcesLabel: "Gov sources",
      autoMatchedBadge: "Auto",
      manualOverrideBadge: "Manual",
      profileHeading: "2. Family",
      profileFocusNote:
        "Fixed model household: combines overlapping constraints—formula, diapers, winter heat loss, and walking with young kids—to surface supply gaps clearly.",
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
      scenarioTargetPrefix: "Goal",
      beyond72hLabel: "Beyond 72h",
      officialContextLabel: "Official context",
      willFailBadge: "Depletes {gauge}",
      depletedLabel: "Depleted",
      previewBadge: "Choice {choice}",
      previewFailSuffix: "Depleted",
      previewLockedSuffix: "If equipped: {card}",
      gaugeLossLegend: "Drop",
      gaugeGainLegend: "Gain",
      selectHint: "Select a choice to preview exact gauge changes",
      confirmChoiceBtn: "Proceed with Choice {choice}",
      confirmChoiceFailBtn: "Proceed with {choice} ({gauge} depletes)",
      confirmChoiceLockedBtn: "Locked · Needs {card}",
      fastForwardOn: "Auto-advance ON",
      fastForwardOff: "Auto-advance OFF",
      fastForwardHint:
        "Automatically advances 1–2h timeline beats every 1.5s when ON",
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
        shelter: "SHELTER",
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
      shelterPhase: {
        3: "Shelter Water & Rations",
        4: "Shelter Night 2",
        5: "Shelter Relief Stretch",
      },
      turn: {
        0: {
          title: "Power & Water Out",
          prompt: "Aftershocks hit. 1yo needs milk; 4yo needs dinner.",
          choiceA: "Cassette stove: warm meal",
          noteA: "Tip: Ventilate regularly indoors to prevent CO buildup.",
          choiceB: "Cold snacks in the dark",
          choiceC: "Heavy USB warmer & lights on power bank",
        },
        1: {
          title: "Freezing Night 1",
          prompt: "Drops to {temp}°C. 1yo wakes crying.",
          choiceA: "1-room tent + foil blankets",
          noteA: "Tip: Prioritize floor insulation against condensation & chill.",
          choiceB: "Normal comforters",
          choiceC: "Evacuate on foot to {shelter} ({walk}m)",
        },
        2: {
          title: "No Flush Toilets",
          prompt: "Pipes shut. Diapers & 4yo toilet.",
          choiceA: "Portable toilets + odor bags",
          noteA: "Tip: Seal odor bags tightly and store waste outdoors.",
          choiceB: "Trash bags & newspaper",
          choiceC: "Evacuate to {shelter} for toilets ({walk}m)",
        },
        3: {
          title: "Water Truck Opens",
          prompt: "{water} ({walk}m walk) with 4yo & 1yo.",
          choiceA: "Split run with Neighbor Buddy",
          noteA: "Tip: Carry only safe loads and share check-in times only.",
          choiceB: "Fetch water alone with kids",
          choiceC: "Stay inside & ration",
        },
        4: {
          title: "Night 2 · Low Battery",
          prompt: "Phones at 20%, {temp}°C outside.",
          choiceA: "Daytime car charge + tent",
          noteA: "Tip: Keep the exhaust pipe clear when charging from the car.",
          choiceB: "Car heater overnight",
          warningB:
            "CO poisoning, fuel & DVT risk: clear exhaust, ventilate & run intermittently",
          choiceC: "Phones off in the cold",
          warningC:
            "Alert blackout & dark cold heighten toddler distress and chill",
        },
        5: {
          title: "Final 12 Hours",
          prompt: "4yo anxious after tremor. Aid arrives soon.",
          choiceA: "Check aid updates with Neighbor Buddy & reassure kids",
          noteA: "Tip: Confirm official aid timing together and avoid risky solo trips.",
          choiceB: "Endure quietly with rations",
          warningB:
            "Restless toddlers after tremors increase cold & battery strain",
          choiceC: "Line up early at {shelter}",
        },
      },
      shelterTurn: {
        2: {
          title: "Crowded Shelter Toilets",
          prompt: "Long toilet lines at {shelter}.",
          choiceA: "Use packed portable toilets in privacy stall",
          noteA: "Tip: Seal odor bags tightly and dispose in designated bins.",
          choiceB: "Wait in long shelter toilet lines with kids",
          choiceC: "Return home to resume sheltering in place ({walk}m)",
        },
        3: {
          title: "Shelter Water Rationing",
          prompt: "Strict water limits at {shelter}; huge lines at {water}.",
          choiceA: "Split {water} run & diapers with Neighbor Buddy",
          noteA: "Tip: Agree on return times only without sharing private details.",
          choiceB: "Keep queuing with kids for limited rations",
          choiceC: "Skip lines & stretch small shelter rations",
        },
        4: {
          title: "Shelter Night 2 · Cold Gym Floor",
          prompt: "Gym floor near {temp}°C. Outlets full; 1yo crying near strangers.",
          choiceA: "Set up 1-room privacy tent + ration power bank",
          noteA: "Tip: Keep the privacy tent clear of shelter walkways.",
          choiceB: "Queue for shared gym outlets on thin blankets",
          warningB:
            "Cold floor & shared crowds increase illness and hygiene fatigue.",
          choiceC: "Wait in freezing hallway to avoid waking others",
          warningC:
            "Exposure to icy drafts raises hypothermia risk for 1yo.",
        },
        5: {
          title: "Shelter Fatigue Peak (Final 12h)",
          prompt: "Day 3 in crowded {shelter}. 4yo begs to go home; aid arrives soon.",
          choiceA: "Take turns checking aid updates with Neighbor Buddy while comforting kids",
          noteA: "Tip: Keep one adult with the children while splitting queue checks.",
          choiceB: "Line up early for supply handouts while kids wait",
          warningB:
            "Long waits exhaust young children and drain remaining battery.",
          choiceC: "Verify home safety & return home ({walk}m)",
        },
      },
      outcome: {
        failedBadge: "FAILED AT HOUR",
        survivedBadge: "72H SURVIVED",
        rankLabel: "RANK",
        rootCauseLabel: "Cause",
        recommendedLabel: "Add",
        missingImpactHeading: "Adding these items prevents the next collapse",
        readyForPlanNote:
          "Next step: turn your upgrades into a shopping list and a browser-only printable fridge card.",
        fixAndRetry: "Fix & Retry",
        goToPlan: "Plan & Card",
        goToPlanDirect: "View Plan & Fridge Card",
        retrySame: "Retry",
        savedRunNote: "Saved",
        familyNoteLabel: "Family status",
        familyNote: {
          homeStrong:
            "Stayed warm and sanitary at home, keeping both 4yo and 1yo steady through 72 hours of aftershocks.",
          homeTight:
            "Made it 72h at home, though cold, darkness, and aftershocks took a toll on both kids.",
          shelterWin:
            "Survived at the shelter; crowding and cold gym floors took extra effort with toddlers.",
          failed:
            "Young kids faced severe cold, hygiene, or blackout stress before relief arrived.",
        },
        cause: {
          sanitation: "18 toilet uses/day + 7 diapers/day depleted your kit.",
          warmth: "Night cold outpaced indoor warmth without tent & stove.",
          water: "Drinking, formula & meals exhausted stored water.",
          power: "Battery ran out before relief arrived.",
        },
        shelterCause: {
          sanitation: "Crowded shelter toilets + 7 diapers/day depleted your sanitation kit.",
          warmth: "Freezing walk & cold shelter gym floor outpaced warmth without tent & foil.",
          water: "Limited shelter water rations fell short for drinking & formula.",
          power: "Full shelter outlets left phones & lights dead before relief arrived.",
        },
      },
    },
    plan: {
      title: "72h Plan",
      noWinBadge: "Blueprint",
      rankBadge: "RANK",
      scenarioBannerLabel: "Scenario",
      scalingNotePrefix: "Official target",
      cardScenarioLabel: "Scenario",
      savePlanBtn: "Save",
      savingBtn: "Saving…",
      savedBadge: "Saved",
      saveFailed: "Save failed. Please try again.",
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
      demoShareBtn: "Preview Shared View (Demo)",
      demoModalTitle: "Sample Buddy View (RLS Boundary Demo)",
      demoBanner:
        "DEMO PREVIEW · No sign-in needed · Shows the exact public-only fields returned by PostgreSQL RPC get_buddy_plan()",
      demoBlockedTitle: "Strictly Hidden by RLS & Client Isolation",
      demoBlockedNotes: "Private notes (blocked from anon & RPC)",
      demoBlockedAccount:
        "Owner email & user ID (zero anon grant on household_plans)",
      demoBlockedLocal:
        "Fridge card family reunion spot, home memo, phone & allergies (browser only · never sent to server)",
      demoRedactedTag: "Hidden",
      demoCloseBtn: "Close Demo",
      printHeading: "3. Fridge Card",
      zeroServerBadge: "Browser only · Never sent to server",
      localMeetingPlaceLabel: "Family reunion spot (if separated)",
      localMeetingPlacePlaceholder: "e.g., School front gate (backup: local park)",
      localStreetLabel: "Home memo",
      localStreetPlaceholder: "Local only",
      localPhoneLabel: "Emergency phone",
      localPhonePlaceholder: "090-XXXX-XXXX / 206-555-0100",
      localAllergiesLabel: "Allergies / meds",
      localAllergiesPlaceholder: "e.g., 1yo egg allergy",
      printBtn: "Print / PDF",
      cardTitle: "SURVIVE72 — FAMILY EMERGENCY CARD",
      cardSubtitle: "72-Hour Winter Quake Plan · Detached Home · 2 Adults, 4yo, 1yo",
      cardLocalOnlyTag: "Created in browser · Personal details never sent to server",
      cardShelter: "Meeting Shelter",
      cardWater: "Water Station",
      cardChecklist: "Essential 72h Kit",
      cardBuddyRole: "Neighbor Buddy Role",
      cardContacts: "Family Reunion Spot & Contacts (Browser Only)",
      cardFooter: "Created locally in your browser with Survive72 (personal notes never sent to server)",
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
      closeLabel: "Close sign-in dialog",
      errors: {
        invalidCreds: "Incorrect email or password.",
        passwordShort: "Min 8 characters.",
        userExists: "Email already registered.",
        unreachable: "Backend unreachable.",
        generic: "Authentication failed.",
      },
    },
    footer: {
      disclaimer:
        "Preparedness simulation only — always follow official municipal instructions in a real emergency.",
      privacy:
        "Privacy: street numbers are stripped before search; fridge card addresses, contacts, and notes stay in your browser and are never sent to the server.",
      githubLabel: "GitHub",
      licenseLabel: "MIT License",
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
      heroTitle: "真冬の地震、72時間守れる？",
      quickStart: "すぐ開始",
      areaHeading: "1. エリア",
      areaPlaceholder: "182-0026 / 調布",
      areaLookupBtn: "検索",
      areaLookingUp: "…",
      areaPrivacyCue: "番地は自動除去",
      areaPiiStripped: "番地を自動除去",
      areaSearchingOverlay: "避難所・給水拠点を検索中…",
      presetSelectTitle: "このエリアの避難所を特定できませんでした",
      presetSelectBody:
        "上のプリセットからエリアを選ぶか、別の市区町村名・郵便番号で検索してください。",
      rateLimitTitle: "本日の検索上限に達しました",
      rateLimitGuestBody:
        "ログインしていない場合、実検索は1端末あたり1日10回（ゲスト全体で1日30回）までです。ログインすると1日30回まで検索を続けられます。",
      rateLimitUserBody:
        "本日分の30回をすべて使用しました。上限は日本時間 午前9時（UTC 0時）にリセットされます。",
      rateLimitGlobalBody:
        "サービス全体の1日の上限に達したため、本日の実検索は停止中です。明日（日本時間 午前9時以降）に再度お試しください。",
      rateLimitSignInBtn: "ログインして検索を続ける",
      rateLimitPresetHint: "上のプリセットからエリアを選べば、このまま体験できます。",
      sourcePreset: "標準",
      sourceAgentCore: "実検索",
      sourceRefreshing: "実検索中…",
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
      regionJapan: "日本",
      regionUs: "米国",
      targetDurationLabel: "公式目安",
      officialFactsToggle: "公式被害想定",
      officialSourcesLabel: "政府公式出典",
      autoMatchedBadge: "自動判定",
      manualOverrideBadge: "手動切替",
      profileHeading: "2. 家族構成",
      profileFocusNote:
        "モデルケース固定：ミルク・おむつ・防寒・子連れ移動など制約が重なりやすい「乳幼児2人＋真冬・戸建て」を想定し、備えの抜け漏れを見つけやすくしています。",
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
      scenarioTargetPrefix: "目安",
      beyond72hLabel: "72時間以降",
      officialContextLabel: "公式想定",
      willFailBadge: "{gauge}枯渇",
      depletedLabel: "枯渇",
      previewBadge: "選択肢 {choice}",
      previewFailSuffix: "枯渇",
      previewLockedSuffix: "所持時目安: {card}",
      gaugeLossLegend: "減少分",
      gaugeGainLegend: "回復",
      selectHint: "選択肢を選ぶと上のゲージ変動（数値・減少後）が変化します",
      confirmChoiceBtn: "選択肢 {choice} で進む",
      confirmChoiceFailBtn: "選択肢 {choice} で進む（{gauge}枯渇）",
      confirmChoiceLockedBtn: "選択不可 · 必要: {card}",
      fastForwardOn: "自動進行 ON",
      fastForwardOff: "自動進行 OFF",
      fastForwardHint:
        "ONにすると1〜2時間ごとのイベントを1.5秒ごとに自動で進めます",
      nextBeatBtn: "確認・次へ（+{hours}時間）",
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
        shelter: "避難所",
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
      shelterPhase: {
        3: "避難所の給水・配給",
        4: "避難所・2日目の夜",
        5: "避難所・支援到達まで",
      },
      turn: {
        0: {
          title: "停電・断水の夕暮れ",
          prompt: "余震の中、1歳のミルクと4歳の夕食。",
          choiceA: "カセットコンロで温かい食事",
          noteA: "※室内では一酸化炭素中毒を防ぐため定期換気",
          choiceB: "暗い中で乾き物のみ",
          choiceC: "モバイルバッテリーでUSB保温・ライトを多用する",
        },
        1: {
          title: "真冬1日目の夜",
          prompt: "室内{temp}℃付近。1歳が夜泣き。",
          choiceA: "1室テント＋アルミシート",
          noteA: "※結露や冷え込みに備え床からの断熱を優先",
          choiceB: "普段の布団だけ重ねる",
          choiceC: "{shelter}へ徒歩避難（{walk}分）",
        },
        2: {
          title: "トイレ停止",
          prompt: "断水。おむつ替えと4歳のトイレ。",
          choiceA: "簡易トイレ＋防臭袋",
          noteA: "※使用後は防臭袋を密閉し、ゴミは屋外の指定場所へ",
          choiceB: "ゴミ袋と新聞紙で代用",
          choiceC: "{shelter}へ避難して仮設トイレを使う（{walk}分）",
        },
        3: {
          title: "応急給水が開始",
          prompt: "{water}（徒歩{walk}分）。",
          choiceA: "近隣バディと分担給水",
          noteA: "※持ち歩くのは必要量に絞り、連絡時間だけ共有",
          choiceB: "子ども連れで単独往復",
          choiceC: "残りの水を節約",
        },
        4: {
          title: "2日目の夜・電池低下",
          prompt: "スマホ20%、外気{temp}℃。",
          choiceA: "日中車充電＋夜はテント",
          noteA: "※車での充電時は排気口周辺が塞がっていないか確認",
          choiceB: "一晩中、車の暖房",
          warningB:
            "CO中毒・燃料枯渇・エコノミークラス症候群に注意：排気口確認と換気・間欠運転",
          choiceC: "電源オフで我慢",
          warningC:
            "情報遮断と暗闇で子どもが怯え、寒さの負担が増大",
        },
        5: {
          title: "支援まであと12時間",
          prompt: "余震に4歳が不安。",
          choiceA: "近隣バディと安否・支援情報を確認し、子どもを安心させる",
          noteA: "※支援開始時刻や集合場所を確認し、無理な単独外出を避ける",
          choiceB: "静かに耐える",
          warningB:
            "余震と退屈で4歳・1歳が落ち着かず、体調・電池の消耗が増大",
          choiceC: "{shelter}へ早めに並ぶ",
        },
      },
      shelterTurn: {
        2: {
          title: "避難所のトイレ長蛇の列",
          prompt: "{shelter}は仮設トイレ不足で長蛇の列。",
          choiceA: "持参の簡易トイレ＋防臭袋で個室対応",
          noteA: "※使用後は防臭袋を密閉し、指定の収集場所へ",
          choiceB: "子ども2人と仮設トイレの列に並び続ける",
          choiceC: "自宅の安全を確認し在宅避難へ戻る（{walk}分）",
        },
        3: {
          title: "避難所の配給水・おむつ不足",
          prompt: "{shelter}の配給は1人少量制限。{water}の給水車も大行列。",
          choiceA: "近隣バディと連携し{water}で分担給水・おむつ補充",
          noteA: "※個人情報は送らず連絡時間と持ち帰り量だけ共有",
          choiceB: "避難所の配給列に子ども連れで並び続ける",
          choiceC: "列を諦め配給の少量のみで我慢する",
        },
        4: {
          title: "避難所2日目の夜・体育館の底冷え",
          prompt: "体育館は{temp}℃級の底冷え。電源は満員、1歳の夜泣きに周囲の視線。",
          choiceA: "持参テントで仕切り＋バッテリー節約運用",
          noteA: "※避難所では周囲の通路を塞がない位置に設置",
          choiceB: "共有コンセントに並び毛布だけで夜を明かす",
          warningB:
            "床からの冷えと混雑で体調悪化・衛生消耗のリスク上昇",
          choiceC: "夜泣きを避け寒い廊下・玄関で過ごす",
          warningC:
            "すきま風と底冷えにより1歳の低体温リスクが急上昇",
        },
        5: {
          title: "避難所生活の疲労ピーク（残り12時間）",
          prompt: "発災3日目の{shelter}。4歳が「おうちに帰りたい」と限界寸前。物資到着は間近。",
          choiceA: "近隣バディと交代で配給情報を確認し、子どもに寄り添う",
          noteA: "※大人1人が子どものそばに残り、情報確認と待機を分担",
          choiceB: "物資配給の列に早朝から並び子どもに我慢してもらう",
          warningB:
            "長時間の待機で子どもが消耗し、電池・保温ロスが増加",
          choiceC: "自宅の安全を確認し在宅避難へ戻る（{walk}分）",
        },
      },
      outcome: {
        failedBadge: "時間目で失敗",
        survivedBadge: "72時間クリア",
        rankLabel: "ランク",
        rootCauseLabel: "原因",
        recommendedLabel: "補強",
        missingImpactHeading: "次の備蓄を追加するとリスクを回避できます",
        readyForPlanNote:
          "買い足しリストと、個人情報をサーバーへ送信しない冷蔵庫カードにすぐ反映できます。",
        fixAndRetry: "補強してリトライ",
        goToPlan: "計画・カードへ",
        goToPlanDirect: "計画・冷蔵庫カードを見る",
        retrySame: "やり直す",
        savedRunNote: "保存済",
        familyNoteLabel: "家族の様子",
        familyNote: {
          homeStrong:
            "在宅で温かさと衛生を保ち、余震が続く中でも4歳・1歳を落ち着かせて72時間を乗り切れました。",
          homeTight:
            "在宅で72時間を乗り切りましたが、暗闇や寒さで子どもの疲労が溜まりやすい状況でした。",
          shelterWin:
            "避難所で完走しましたが、体育館の冷えと混雑は乳幼児連れには大きな負担です。",
          failed:
            "支援到達前に、寒さ・衛生・停電のいずれかで乳幼児の安全維持が限界に達しました。",
        },
        cause: {
          sanitation: "1日約18回トイレ＋おむつ7枚で枯渇。",
          warmth: "夜間の急冷にテント・コンロが不足。",
          water: "飲料・ミルク・調理の水が枯渇。",
          power: "支援到着前に電池が枯渇。",
        },
        shelterCause: {
          sanitation: "避難所のトイレ混雑＋1日7枚のおむつ消費で衛生が枯渇。",
          warmth: "避難移動と体育館の底冷えに対し、防寒・テント装備が不足。",
          water: "避難所の配給制限により飲料・ミルク用の水が枯渇。",
          power: "避難所の電源満員で充電できず、支援到着前に電池が枯渇。",
        },
      },
    },
    plan: {
      title: "72時間防災計画",
      noWinBadge: "推奨",
      rankBadge: "ランク",
      scenarioBannerLabel: "想定災害",
      scalingNotePrefix: "公式目安",
      cardScenarioLabel: "想定災害",
      savePlanBtn: "保存",
      savingBtn: "保存中…",
      savedBadge: "保存済",
      saveFailed: "保存に失敗しました。再試行してください。",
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
      demoShareBtn: "共有ビューのサンプルを見る（デモ）",
      demoModalTitle: "バディ共有ビュー サンプル（RLS分離デモ）",
      demoBanner:
        "デモ表示・ログイン不要｜PostgreSQL RLS＋get_buddy_plan() が公開する最小項目のみ表示",
      demoBlockedTitle: "RLS・端末内分離によりバディへ絶対に渡らない項目",
      demoBlockedNotes: "非公開メモ（RLSにより未認証・RPCから遮断）",
      demoBlockedAccount:
        "メール・アカウントID（household_plans に anon 権限なし）",
      demoBlockedLocal:
        "冷蔵庫カードの集合場所・自宅メモ・電話・アレルギー（ブラウザ内のみ・サーバー非送信）",
      demoRedactedTag: "非公開（遮断済）",
      demoCloseBtn: "閉じる",
      printHeading: "3. 冷蔵庫カード",
      zeroServerBadge: "ブラウザ内のみ・サーバー非送信",
      localMeetingPlaceLabel: "家族がバラバラな時の集合場所",
      localMeetingPlacePlaceholder: "例：〇〇小の正門前（第2候補：〇〇公園）",
      localStreetLabel: "自宅メモ",
      localStreetPlaceholder: "送信されません",
      localPhoneLabel: "緊急連絡先",
      localPhonePlaceholder: "090-XXXX-XXXX",
      localAllergiesLabel: "アレルギー・持病",
      localAllergiesPlaceholder: "例：1歳 卵アレルギー",
      printBtn: "印刷 / PDF",
      cardTitle: "SURVIVE72 — 家族の防災カード",
      cardSubtitle: "真冬地震 72時間在宅避難プラン｜戸建て・大人2・4歳・1歳",
      cardLocalOnlyTag: "ブラウザ内で作成｜番地・連絡先等はサーバー非送信",
      cardShelter: "集合・指定避難所",
      cardWater: "応急給水拠点",
      cardChecklist: "72時間必須チェック",
      cardBuddyRole: "近隣バディ役割",
      cardContacts: "家族の集合場所・連絡先メモ（ブラウザ内のみ）",
      cardFooter: "Survive72 でブラウザ内作成（番地や連絡先等はサーバーに送信されません）",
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
      closeLabel: "ログイン画面を閉じる",
      errors: {
        invalidCreds: "メールまたはパスワードが違います。",
        passwordShort: "8文字以上で入力してください。",
        userExists: "登録済みのメールアドレスです。",
        unreachable: "接続できません。",
        generic: "認証に失敗しました。",
      },
    },
    footer: {
      disclaimer:
        "防災シミュレーション用であり、実際の災害時は自治体・公的機関の公式指示を優先してください。",
      privacy:
        "プライバシー：番地は検索前に自動除去。冷蔵庫カードの番地・連絡先・メモ等はブラウザ内のみで扱われ、サーバーには送信されません。",
      githubLabel: "GitHub",
      licenseLabel: "MIT ライセンス",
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

export function formatSourceDisplay(
  title: string | undefined,
  url: string | undefined,
  lang: Locale,
): string {
  const cleaned = (title ?? "").trim();
  if (cleaned && !/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  if (url) {
    try {
      return new URL(url).hostname.replace(/^www\./i, "");
    } catch {
      // fall through to localized fallback
    }
  }
  return lang === "ja" ? "公式出典" : "Official Source";
}

export function getCitationLabel(cite: CitationLink, lang: Locale): string {
  const localized =
    lang === "ja"
      ? (cite.titleJa ?? cite.title)
      : (cite.titleEn ?? cite.title);
  return formatSourceDisplay(localized, cite.url, lang);
}
