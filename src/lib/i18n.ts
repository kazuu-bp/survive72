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
    returnIntroAria: string;
  };
  intro: {
    scenarioBadge: string;
    titleLine1: string;
    titleHighlight: string;
    titleLine2: string;
    lead: string;
    startBtn: string;
    privacyNote: string;
    whyTitle: string;
    whyBodyBefore: string;
    whyStrong1: string;
    whyBodyMiddle: string;
    whyStrong2: string;
    whyBodyBetween: string;
    whyStrong3: string;
    whyBodyAfter: string;
    stepsTitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    getTitle: string;
    getBodyBefore: string;
    getStrong1: string;
    getBodyMiddle: string;
    getStrong2: string;
    getBodyAfter: string;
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
    areaSearchingSubFormat: string;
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
    stepATitle: string;
    stepASub: string;
    waterPerDayUnit: string;
    waterSub1: string;
    waterSub2: string;
    waterSub3: string;
    waterTotalHintFormat: string;
    stepBTitle: string;
    adultsLabel: string;
    adultsRange: string;
    adultsMinusAria: string;
    adultsPlusAria: string;
    childrenLabel: string;
    childrenRange: string;
    childrenMinusAria: string;
    childrenPlusAria: string;
    attrInfant: string;
    attrMeds: string;
    attrCar: string;
    stepCTitle: string;
    stepCSub: string;
    resetStockBtn: string;
    resetStockToast: string;
    fixBannerTitle: string;
    missingHighlight: string;
    startGameFooterNote: string;
    startChallenge: string;
    stockCards: {
      water: { cat: string; title: string; sub: string };
      foodMeals: { cat: string; titleBase: string; titleInfantSuffix: string; titleMedsSuffix: string; sub: string };
      toilets: { cat: string; title: string; sub: string; noneLabel: string; unitSuffix: string };
      diapers: { cat: string; title: string; subActive: string; subDisabled: string; unitSuffix: string };
      power: {
        cat: string;
        title: string;
        sub: string;
        capNone: string;
        cap10k: string;
        cap20k: string;
        lightLabel: string;
      };
      gasCans: { cat: string; title: string; sub: string; noneLabel: string; unitSuffix: string };
      warmthLevel: {
        cat: string;
        title: string;
        sub: string;
        opt0: string;
        opt1: string;
        opt2: string;
        opt3: string;
      };
      neighborLevel: {
        cat: string;
        title: string;
        sub: string;
        opt0: string;
        opt1: string;
        opt2: string;
        opt3: string;
      };
    };
  };
  play: {
    hourLabel: string;
    turnLabel: string;
    resetBtn: string;
    editDeckBtn: string;
    remWaterLabel: string;
    remToiletLabel: string;
    gaugesHeading: string;
    startBadge: string;
    startTitle: string;
    endedFailedBadge: string;
    endedVictoryBadge: string;
    scenarioTargetPrefix: string;
    beyond72hLabel: string;
    officialContextLabel: string;
    selectHint: string;
    confirmChoiceBtn: string;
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
    requiresStockLabels: {
      gasCans: string;
      warmthLevel: string;
      toiletUses: string;
      neighborLevel: string;
    };
    lightReadyChip: string;
    lightMissingChip: string;
    turn4NoCarChoiceA: string;
    turn4NoCarNoteA: string;
    turn4NoCarChoiceB: string;
    turn4NoCarWarningB: string;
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
      waterRevealPrefix: string;
      waterRevealFormat: string;
      deficitsHeading: string;
      deficitCurrentLabel: string;
      deficitTargetLabel: string;
      allStockReadyNote: string;
      coSafetyLabel: string;
      coSafetyBody: string;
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
    syncLoadingBadge: string;
    syncSavingBadge: string;
    syncSavedBadge: string;
    syncUnsavedBadge: string;
    syncErrorBadge: string;
    saveDisabledHint: string;
    saveFailed: string;
    signInToSave: string;
    shoppingHeading: string;
    shoppingSub: string;
    shoppingEmpty: string;
    gapCurrentLabel: string;
    gapTargetLabel: string;
    supplementalHeading: string;
    supplementalSub: string;
    carTipsHeading: string;
    carOnBadge: string;
    carOffBadge: string;
    carTip1Title: string;
    carTip1Body: string;
    carTip2Title: string;
    carTip2Body: string;
    carTip3Title: string;
    carTip3Body: string;
    carOffHint: string;
    shareHeading: string;
    sharedLabel: string;
    neverSharedLabel: string;
    sharedItems: string[];
    neverSharedItems: string[];
    buddyRoleLabel: string;
    buddyRoleHint: string;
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
    medsCardHint: string;
    printBtn: string;
    cardTitle: string;
    cardSubtitlePrefix: string;
    cardLocalOnlyTag: string;
    cardShelter: string;
    cardWater: string;
    cardChecklistHeadingFormat: string;
    cardBuddyRole: string;
    cardCoSafetyLabel: string;
    cardCoSafetyBody: string;
    cardCarSafetyAddon: string;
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
    verifyTitle: string;
    forgotTitle: string;
    tabSignIn: string;
    tabSignUp: string;
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    submitSignIn: string;
    submitSignUp: string;
    submitForgot: string;
    submitting: string;
    forgotPasswordLink: string;
    forgotDesc: string;
    forgotSentNotice: string;
    verifyPendingBody: string;
    verifyEmailLangNote: string;
    resendBtn: string;
    resendCooldownFormat: string;
    resendSentNotice: string;
    backToSignIn: string;
    guestNote: string;
    closeLabel: string;
    verifiedPageTitle: string;
    verifiedPageDesc: string;
    verifiedSignedInDesc: string;
    verifiedGoPlan: string;
    verifiedGoHome: string;
    verifiedSignInBtn: string;
    resetTitle: string;
    resetDesc: string;
    resetNewPasswordLabel: string;
    resetSubmitBtn: string;
    resetSuccessTitle: string;
    resetSuccessDesc: string;
    resetMissingTokenTitle: string;
    resetMissingTokenDesc: string;
    resetOpenSignInBtn: string;
    errors: {
      invalidCreds: string;
      passwordShort: string;
      userExists: string;
      emailNotVerified: string;
      rateLimitedFormat: string;
      invalidToken: string;
      tokenExpired: string;
      invalidCallback: string;
      unreachable: string;
      generic: string;
    };
  };
  account: {
    openAccountAria: string;
    modalTitle: string;
    closeLabel: string;
    signedInAsLabel: string;
    signOutBtn: string;
    dangerHeading: string;
    dangerDesc: string;
    deleteStartBtn: string;
    confirmTitle: string;
    confirmWarning: string;
    currentPasswordLabel: string;
    cancelBtn: string;
    confirmDeleteBtn: string;
    deletingBtn: string;
    deletedBanner: string;
    dismissBannerAria: string;
    errors: {
      passwordRequired: string;
      invalidPassword: string;
      unauthorized: string;
      rateLimitedFormat: string;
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
      setup: "1. Choose Kit",
      play: "2. 72h Game",
      plan: "3. Plan & Card",
      guestBadge: "Guest",
      signIn: "Sign In",
      signOut: "Sign Out",
      returnIntroAria: "Return to Survive72 intro screen",
    },
    intro: {
      scenarioBadge:
        "Covers major Japan & US disaster scenarios (Nankai Trough, Cascadia & more)",
      titleLine1: "With what you have at home right now,",
      titleHighlight: "72 hours",
      titleLine2: "— can your family make it?",
      lead: "Pick the supplies currently in your home and rehearse 3 winter days without power or water. See exactly how much more you need, then build a printable emergency card for your fridge.",
      startBtn: "Start",
      privacyNote:
        "No sign-up required · Your inputs stay in your browser (never sent to the server)",
      whyTitle: "Why 72 hours?",
      whyBodyBefore:
        "After a major earthquake, relief supplies and lifeline repairs typically begin ramping up after ",
      whyStrong1: "about 3 days (72 hours)",
      whyBodyMiddle: ". Some disasters require ",
      whyStrong2: "waiting 3+ days",
      whyBodyBetween:
        ", so 72 hours serves as ",
      whyStrong3: "a practical starting benchmark",
      whyBodyAfter: " to check what you have at home.",
      stepsTitle: "3 simple steps",
      step1Title: "1. Choose Kit:",
      step1Desc: "Guess daily water needs and pick current home stock",
      step2Title: "2. 72h Game:",
      step2Desc: "Rehearse winter blackout and water shutoff across 6 turns",
      step3Title: "3. Plan & Card:",
      step3Desc: "Review exact gaps and print your family fridge card",
      getTitle: "What you get",
      getBodyBefore:
        "Spot the gap between intuition and official targets, with a concrete list showing ",
      getStrong1: "how many more liters, meals, and toilet packs",
      getBodyMiddle:
        " you need. Finish by creating a browser-only ",
      getStrong2: "family emergency card",
      getBodyAfter: " with shelter and water station info to post on your fridge.",
    },
    setup: {
      heroTitle: "Survive 72 winter hours after a quake?",
      quickStart: "Start 72h Game",
      areaHeading: "Area & Disaster Scenario",
      areaPlaceholder: "182-0026 / Chofu",
      areaLookupBtn: "Search",
      areaLookingUp: "Searching…",
      areaPrivacyCue: "No street numbers",
      areaPiiStripped: "Street details stripped",
      areaSearchingOverlay: "Searching shelters & water stations…",
      areaSearchingSubFormat:
        'Looking up official shelter & water info for "{query}"',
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
      rateLimitPresetHint:
        "You can still play now by picking a preset area above.",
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
      stepATitle: "How much water do you think 1 person needs per day?",
      stepASub:
        "Go with your gut. We'll compare your guess with the official guideline after the game.",
      waterPerDayUnit: "/person/day",
      waterSub1: "Two 500ml bottles",
      waterSub2: "One 2L bottle",
      waterSub3: "One and a half 2L bottles",
      waterTotalHintFormat: "{people} ppl × 3d: {total}L",
      stepBTitle: "Family & Household",
      adultsLabel: "Adults",
      adultsRange: "1–4",
      adultsMinusAria: "Decrease adults",
      adultsPlusAria: "Increase adults",
      childrenLabel: "Children",
      childrenRange: "0–4",
      childrenMinusAria: "Decrease children",
      childrenPlusAria: "Increase children",
      attrInfant: "Infant / toddler (diapers & formula)",
      attrMeds: "Daily meds / medical condition",
      attrCar: "Family car",
      stepCTitle: "Select What You Have at Home Right Now",
      stepCSub:
        "Pick the closest amounts currently in your home. We'll test whether it's enough during the game.",
      resetStockBtn: "Reset to defaults",
      resetStockToast: "Reset to default values",
      fixBannerTitle: "Shortfall items from your last run are highlighted",
      missingHighlight: "Short",
      startGameFooterNote:
        "Simulates 72 winter hours without power or water using the exact amounts you picked above.",
      startChallenge: "Start 72h Game with This Kit",
      stockCards: {
        water: {
          cat: "Water",
          title: "Drinking Water (Household Total)",
          sub: "Total bottled water currently stored at home",
        },
        foodMeals: {
          cat: "Food & Meds",
          titleBase: "Emergency Food",
          titleInfantSuffix: " · Formula & Baby Food",
          titleMedsSuffix: " · Daily Meds",
          sub: "No-cook ready meals currently on hand (household total)",
        },
        toilets: {
          cat: "Sanitation",
          title: "Portable Toilets + Odor Bags",
          sub: "Backup when flush toilets stop during water shutoffs",
          noneLabel: "None",
          unitSuffix: " uses",
        },
        diapers: {
          cat: "Infant",
          title: "Diapers (incl. everyday stock)",
          subActive: "Total diapers currently at home (everyday stock counts)",
          subDisabled: "Disabled while 'Infant / toddler' is off",
          unitSuffix: " pcs",
        },
        power: {
          cat: "Power & Light",
          title: "Power Bank & Light",
          sub: "Pick battery capacity and lighting separately",
          capNone: "No bank",
          cap10k: "10,000mAh",
          cap20k: "20,000mAh+",
          lightLabel: "Light ready (LED lantern / flashlight)",
        },
        gasCans: {
          cat: "Cooking & Heat",
          title: "Cassette Stove & Gas Canisters",
          sub: "Spare butane canisters for hot water and warm meals",
          noneLabel: "None",
          unitSuffix: " cans",
        },
        warmthLevel: {
          cat: "Warmth",
          title: "Winter Warmth Gear",
          sub: "Gear to survive nights without electric heating",
          opt0: "Blankets",
          opt1: "+Warmers",
          opt2: "+Foil",
          opt3: "Tent+Kit",
        },
        neighborLevel: {
          cat: "Community",
          title: "Neighbor Mutual Aid",
          sub: "Agreement to check in and share water runs nearby",
          opt0: "None",
          opt1: "Familiar",
          opt2: "Contacts",
          opt3: "Agreed",
        },
      },
    },
    play: {
      hourLabel: "H",
      turnLabel: "Turn",
      resetBtn: "Reset",
      editDeckBtn: "Edit Kit",
      remWaterLabel: "Water left",
      remToiletLabel: "Toilets left",
      gaugesHeading: "Survival Gauges",
      startBadge: "QUAKE HIT",
      startTitle: "72h Survival Start",
      endedFailedBadge: "GAME OVER",
      endedVictoryBadge: "CLEARED",
      scenarioTargetPrefix: "Goal",
      beyond72hLabel: "Beyond 72h",
      officialContextLabel: "Official context",
      selectHint: "Select an action to proceed",
      confirmChoiceBtn: "Proceed with Choice {choice}",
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
      requiresStockLabels: {
        gasCans: "Cassette stove (1+ canister)",
        warmthLevel: "Foil sheet / indoor tent",
        toiletUses: "Portable toilets (10+ uses)",
        neighborLevel: "Neighbor mutual-aid agreement",
      },
      lightReadyChip: "Light ready: phone battery conserved",
      lightMissingChip: "No light: phone flashlight drains power sharply",
      turn4NoCarChoiceA: "Conserve power bank + huddle in indoor tent",
      turn4NoCarNoteA:
        "Tip: Switch phones to low-power mode between official alert checks.",
      turn4NoCarChoiceB: "Keep phones & lights active on battery all night",
      turn4NoCarWarningB:
        "Continuous night power drain leaves little margin before aid arrives.",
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
          prompt: "Aftershocks hit. Your family needs safe warmth and dinner.",
          choiceA: "Cassette stove: warm meal & hot water",
          noteA: "Tip: Ventilate regularly indoors to prevent CO buildup.",
          choiceB: "Cold snacks in the dark",
          choiceC: "Heavy USB warmer & lights on power bank",
        },
        1: {
          title: "Freezing Night 1",
          prompt: "Drops to {temp}°C with no indoor heating.",
          choiceA: "1-room tent + foil blankets",
          noteA: "Tip: Prioritize floor insulation against condensation & chill.",
          choiceB: "Normal comforters only",
          choiceC: "Evacuate on foot to {shelter} ({walk}m)",
        },
        2: {
          title: "No Flush Toilets",
          prompt: "Pipes shut. Toilet hygiene becomes urgent.",
          choiceA: "Portable toilets + odor bags",
          noteA: "Tip: Seal odor bags tightly and store waste outdoors.",
          choiceB: "Trash bags & newspaper",
          choiceC: "Evacuate to {shelter} for toilets ({walk}m)",
        },
        3: {
          title: "Water Truck Opens",
          prompt: "{water} ({walk}m walk). Long queues in the cold.",
          choiceA: "Take turns hauling water with a neighbor",
          noteA: "Tip: Carry only safe loads and share check-in times only.",
          choiceB: "Fetch water alone on foot",
          choiceC: "Stay inside & ration remaining water",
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
            "Alert blackout & dark cold heighten stress and chill",
        },
        5: {
          title: "Final 12 Hours",
          prompt: "Aftershocks continue. Relief supplies arrive soon.",
          choiceA: "Check aid updates with a neighbor & stay calm",
          noteA: "Tip: Confirm official aid timing together and avoid risky solo trips.",
          choiceB: "Endure quietly with remaining rations",
          warningB:
            "Fatigue after tremors increases cold & battery strain",
          choiceC: "Line up early at {shelter}",
        },
      },
      shelterTurn: {
        2: {
          title: "Crowded Shelter Toilets",
          prompt: "Long toilet lines at {shelter}.",
          choiceA: "Use packed portable toilets in privacy stall",
          noteA: "Tip: Seal odor bags tightly and dispose in designated bins.",
          choiceB: "Wait in long shelter toilet lines",
          choiceC: "Return home to resume sheltering in place ({walk}m)",
        },
        3: {
          title: "Shelter Water Rationing",
          prompt: "Strict water limits at {shelter}; huge lines at {water}.",
          choiceA: "Split {water} run with a neighbor",
          noteA: "Tip: Agree on return times only without sharing private details.",
          choiceB: "Keep queuing for limited rations",
          choiceC: "Skip lines & stretch small shelter rations",
        },
        4: {
          title: "Shelter Night 2 · Cold Gym Floor",
          prompt: "Gym floor near {temp}°C. Outlets full; noise keeps everyone awake.",
          choiceA: "Set up 1-room privacy tent + ration power bank",
          noteA: "Tip: Keep the privacy tent clear of shelter walkways.",
          choiceB: "Queue for shared gym outlets on thin blankets",
          warningB:
            "Cold floor & shared crowds increase illness and hygiene fatigue.",
          choiceC: "Wait in freezing hallway to avoid waking others",
          warningC:
            "Exposure to icy drafts raises hypothermia risk.",
        },
        5: {
          title: "Shelter Fatigue Peak (Final 12h)",
          prompt: "Day 3 in crowded {shelter}. Aid arrives soon.",
          choiceA: "Take turns checking aid updates with a neighbor",
          noteA: "Tip: Avoid leaving family unattended while splitting queue checks.",
          choiceB: "Line up early for supply handouts",
          warningB:
            "Long waits increase exhaustion and drain remaining battery.",
          choiceC: "Verify home safety & return home ({walk}m)",
        },
      },
      outcome: {
        failedBadge: "FAILED AT HOUR",
        survivedBadge: "72H SURVIVED",
        rankLabel: "RANK",
        rootCauseLabel: "Cause",
        waterRevealPrefix: "Your water guess (A)",
        waterRevealFormat:
          "{guess}L/person/day → Official guideline is 3L/person/day ({people} ppl × 3 days = {total}L total).",
        deficitsHeading: "What else you need to add ({count} items)",
        deficitCurrentLabel: "Current",
        deficitTargetLabel: "72h target",
        allStockReadyNote:
          "All 8 core items meet or exceed the 72-hour target.",
        coSafetyLabel: "Safety note:",
        coSafetyBody:
          "Never use a cassette stove inside an indoor tent. Always ventilate well to prevent carbon monoxide (CO) poisoning.",
        readyForPlanNote:
          "Next step: review supplemental items and create a browser-only printable fridge card.",
        fixAndRetry: "Adjust Kit & Retry",
        goToPlan: "Plan & Fridge Card",
        goToPlanDirect: "View Plan & Fridge Card",
        retrySame: "Retry",
        savedRunNote: "Saved",
        familyNoteLabel: "Status",
        familyNote: {
          homeStrong:
            "Stayed warm and sanitary at home with enough margin through 72 hours of aftershocks.",
          homeTight:
            "Made it 72h at home, though cold, darkness, and tight reserves added significant strain.",
          shelterWin:
            "Survived at the shelter; crowding and cold gym floors took extra effort.",
          failed:
            "Severe cold, sanitation, water, or power shortages forced sheltering in place to stop before relief arrived.",
        },
        cause: {
          sanitation: "Flush toilet shutdown and limited sanitation supplies depleted hygiene.",
          warmth: "Night cold outpaced indoor warmth without adequate thermal gear & heat.",
          water: "Drinking, cooking & meal needs exhausted stored water and food.",
          power: "Battery and lighting ran out before relief arrived.",
        },
        shelterCause: {
          sanitation: "Crowded shelter toilets overwhelmed limited sanitation supplies.",
          warmth: "Freezing walk & cold shelter gym floor outpaced warmth without tent & foil.",
          water: "Limited shelter water rations fell short of household needs.",
          power: "Full shelter outlets left phones & lights dead before relief arrived.",
        },
      },
    },
    plan: {
      title: "Action Plan & Card",
      noWinBadge: "Blueprint",
      rankBadge: "RANK",
      scenarioBannerLabel: "Scenario",
      scalingNotePrefix: "Official target",
      cardScenarioLabel: "Scenario",
      savePlanBtn: "Save",
      savingBtn: "Saving…",
      savedBadge: "Saved",
      syncLoadingBadge: "Loading…",
      syncSavingBadge: "Syncing…",
      syncSavedBadge: "Auto-saved",
      syncUnsavedBadge: "Unsaved",
      syncErrorBadge: "Sync error",
      saveDisabledHint: "All changes are already saved",
      saveFailed: "Save failed. Please try again.",
      signInToSave: "Sign In",
      shoppingHeading: "1. What Else to Prepare (Gaps)",
      shoppingSub:
        "Calculated directly from your current home stock vs. 72-hour household targets.",
      shoppingEmpty:
        "All core 72-hour supplies are covered. Check supplemental items and your fridge card below.",
      gapCurrentLabel: "Now",
      gapTargetLabel: "72h target",
      supplementalHeading: "2. Good-to-Have Extras",
      supplementalSub: "Everyday items and advance habits that prevent friction",
      carTipsHeading: "If You Have a Car",
      carOnBadge: "Car ON",
      carOffBadge: "Car OFF",
      carTip1Title: "Keep fuel tank at least half full",
      carTip1Body: "Provides a backup charger and temporary shelter during blackouts.",
      carTip2Title: "Store a 12V cigarette-lighter USB charger",
      carTip2Body: "Simple insurance for keeping phones charged when outlets fail.",
      carTip3Title: "Winter car-shelter warnings",
      carTip3Body:
        "Watch for CO poisoning from snow-blocked exhaust pipes and blood clots (DVT) — stay hydrated and move your legs.",
      carOffHint:
        "Turn on 'Family car' in Step 1 to see car-charging and winter car-shelter precautions.",
      shareHeading: "3. Neighbor Share Link",
      sharedLabel: "Shared",
      neverSharedLabel: "Private",
      sharedItems: ["Shelter", "Water", "Role", "Kit"],
      neverSharedItems: ["Stock details", "Email", "Card memos"],
      buddyRoleLabel: "Mutual-aid role",
      buddyRoleHint:
        "Choose a preset only — no free-text personal notes are stored on the server.",
      generateShareBtn: "Create Link",
      copyShareBtn: "Copy",
      copiedBadge: "Copied",
      revokeShareBtn: "Revoke",
      openShareBtn: "Open",
      shareActiveBadge: "Active",
      shareDisabledBadge: "Off",
      demoShareBtn: "Preview Shared View (Demo)",
      // Backed by PostgreSQL 17 RLS + SECURITY DEFINER RPC public.get_buddy_plan(p_token uuid)
      // with zero anon grant on public.household_plans. Keep user-facing UI free of DB jargon.
      demoModalTitle: "Sample Neighbor Share View",
      demoBanner:
        "DEMO PREVIEW · No sign-in needed · Only the public items below are shown to shared neighbors",
      demoBlockedTitle: "Never Shared With Neighbors",
      demoBlockedNotes: "Household counts, stock quantities & checklists (visible only to you)",
      demoBlockedAccount:
        "Email address & account info (never exposed via share links)",
      demoBlockedLocal:
        "Fridge card family reunion spot, home memo, phone & allergies (browser only · never sent to server)",
      demoRedactedTag: "Hidden",
      demoCloseBtn: "Close Demo",
      printHeading: "4. Family Emergency Card (Fridge Printout)",
      zeroServerBadge: "Browser only · Never sent to server",
      localMeetingPlaceLabel: "Family reunion spot (if separated)",
      localMeetingPlacePlaceholder: "e.g., School front gate (backup: local park)",
      localStreetLabel: "Home memo",
      localStreetPlaceholder: "Local only",
      localPhoneLabel: "Emergency phone",
      localPhonePlaceholder: "090-XXXX-XXXX / 206-555-0100",
      localAllergiesLabel: "Allergies / meds",
      localAllergiesPlaceholder: "e.g., egg allergy, daily prescription",
      medsCardHint: "Include copy of medication record",
      printBtn: "Print / PDF",
      cardTitle: "SURVIVE72 — FAMILY EMERGENCY CARD",
      cardSubtitlePrefix: "72-Hour Winter Quake Plan",
      cardLocalOnlyTag: "Created in browser · Never sent to server",
      cardShelter: "Meeting Shelter",
      cardWater: "Water Station",
      cardChecklistHeadingFormat: "72-Hour Kit Checklist ({count} items)",
      cardBuddyRole: "Neighbor Mutual-Aid Role",
      cardCoSafetyLabel: "Safety warning:",
      cardCoSafetyBody:
        "Do NOT use a cassette stove inside an indoor tent (always ventilate to prevent CO poisoning).",
      cardCarSafetyAddon:
        " When resting in a car in winter, watch for snow-blocked exhaust pipes and DVT.",
      cardContacts: "Family Reunion Spot & Contacts (Browser Only)",
      cardFooter:
        "Created locally in your browser with Survive72 (personal notes never sent to server)",
    },
    share: {
      badge: "Neighbor Share",
      title: "Meeting Plan",
      shelterLabel: "Meeting Shelter",
      waterLabel: "Water Station",
      winterLabel: "Winter Low",
      walkLabel: "min",
      buddyRoleLabel: "Mutual-Aid Role",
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
      verifyTitle: "Check Your Email",
      forgotTitle: "Reset Password",
      tabSignIn: "Sign In",
      tabSignUp: "Sign Up",
      nameLabel: "Name",
      emailLabel: "Email",
      passwordLabel: "Password (min 8 chars)",
      showPasswordAria: "Show password",
      hidePasswordAria: "Hide password",
      submitSignIn: "Sign In",
      submitSignUp: "Create Account",
      submitForgot: "Send Reset Link",
      submitting: "Working…",
      forgotPasswordLink: "Forgot password?",
      forgotDesc: "Enter your email address to receive a password reset link.",
      forgotSentNotice:
        "If an account exists for that email, a reset link has been sent. Please check your inbox and spam folder.",
      verifyPendingBody:
        "Open the verification link sent to your email address before signing in.",
      verifyEmailLangNote:
        "If you don't see it within a minute, check your spam folder.",
      resendBtn: "Resend verification email",
      resendCooldownFormat: "Resend in {seconds}s",
      resendSentNotice: "Verification email requested.",
      backToSignIn: "Back to Sign In",
      guestNote: "Play & print need no account.",
      closeLabel: "Close sign-in dialog",
      verifiedPageTitle: "Email Verified",
      verifiedPageDesc:
        "Your email address is confirmed. Sign in to sync your household plan across devices.",
      verifiedSignedInDesc:
        "Your email address is confirmed and you are signed in.",
      verifiedGoPlan: "Open Plan & Card",
      verifiedGoHome: "Go to Setup",
      verifiedSignInBtn: "Sign In",
      resetTitle: "Set New Password",
      resetDesc: "Choose a new password with at least 8 characters.",
      resetNewPasswordLabel: "New password (min 8 chars)",
      resetSubmitBtn: "Update Password",
      resetSuccessTitle: "Password Updated",
      resetSuccessDesc: "You can now sign in with your new password.",
      resetMissingTokenTitle: "Reset link missing or invalid",
      resetMissingTokenDesc:
        "Open the password reset link from your email, or request a new one.",
      resetOpenSignInBtn: "Sign In",
      errors: {
        invalidCreds: "Incorrect email or password.",
        passwordShort: "Min 8 characters.",
        userExists: "Email already registered.",
        emailNotVerified:
          "Please verify your email address first before signing in.",
        rateLimitedFormat:
          "Too many requests. Please try again in {seconds}s.",
        invalidToken: "This reset link is invalid or has already been used.",
        tokenExpired: "This reset link has expired. Please request a new one.",
        invalidCallback: "Verification redirect URL is not allowed.",
        unreachable: "Backend unreachable.",
        generic: "Authentication failed.",
      },
    },
    account: {
      openAccountAria: "Open account settings",
      modalTitle: "Account",
      closeLabel: "Close account dialog",
      signedInAsLabel: "Signed in as",
      signOutBtn: "Sign Out",
      dangerHeading: "Delete Account",
      dangerDesc:
        "Permanently removes your account, saved plan, active share links, and run history. This cannot be undone.",
      deleteStartBtn: "Delete Account…",
      confirmTitle: "Confirm Account Deletion",
      confirmWarning:
        "Your account, saved household plan, active neighbor share links, and rehearsal history will be permanently deleted. This action cannot be undone.",
      currentPasswordLabel: "Current password",
      cancelBtn: "Cancel",
      confirmDeleteBtn: "Delete Permanently",
      deletingBtn: "Deleting…",
      deletedBanner:
        "Your account and saved data have been permanently deleted.",
      dismissBannerAria: "Dismiss account deleted notice",
      errors: {
        passwordRequired: "Enter your current password.",
        invalidPassword: "Incorrect password. Please try again.",
        unauthorized: "Your session has expired. Please sign in again.",
        rateLimitedFormat:
          "Too many attempts. Please try again in {seconds}s.",
        unreachable: "Could not reach the server. Please try again.",
        generic: "Could not delete account. Please try again.",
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
      setup: "1. 備えを選ぶ",
      play: "2. 72時間ゲーム",
      plan: "3. 対策 & カード",
      guestBadge: "ゲスト",
      signIn: "ログイン",
      signOut: "ログアウト",
      returnIntroAria: "Survive72 の導入画面に戻る",
    },
    intro: {
      scenarioBadge:
        "日米の主要災害シナリオ対応（南海トラフ・カスケード沈み込み帯など）",
      titleLine1: "いま家にある備えで、",
      titleHighlight: "72時間",
      titleLine2: "家族は乗り切れる？",
      lead: "自宅の備蓄量をかんたんに選んで、真冬・停電・断水の3日間を体験。「あと何がどれだけ足りないか」を具体的に見つけ、冷蔵庫に貼れる家族の防災カードまで作成できます。",
      startBtn: "スタート",
      privacyNote:
        "登録不要・入力データはブラウザ内のみで処理（外部送信なし）",
      whyTitle: "なぜ「72時間」なの？",
      whyBodyBefore:
        "大きな地震のあと、支援物資やライフライン復旧が本格化するまで",
      whyStrong1: "約3日（72時間）",
      whyBodyMiddle: "かかると言われています。災害によっては",
      whyStrong2: "3日以上の待機",
      whyBodyBetween: "が必要になる場合もありますが、まずは自宅の備えを確認する",
      whyStrong3: "1つの目安",
      whyBodyAfter: "として活用できます。",
      stepsTitle: "3ステップで完結",
      step1Title: "1. 備えを選ぶ：",
      step1Desc: "水の予想と今の備蓄を選択",
      step2Title: "2. 72時間ゲーム：",
      step2Desc: "停電・断水を6ターン体験",
      step3Title: "3. 対策 & カード：",
      step3Desc: "不足分を確認・印刷",
      getTitle: "なにが得られる？",
      getBodyBefore: "自分の感覚と実際の必要量のギャップがわかり、",
      getStrong1: "「あと水は何L・食料は何食・トイレは何回分必要か」",
      getBodyMiddle:
        "がそのままリスト化されます。最後に避難所・給水所入りの",
      getStrong2: "防災カード",
      getBodyAfter: "を作成して冷蔵庫に貼れます（ブラウザ内のみ・外部送信なし）。",
    },
    setup: {
      heroTitle: "真冬の地震、72時間守れる？",
      quickStart: "この備えで始める",
      areaHeading: "エリア・想定災害",
      areaPlaceholder: "182-0026 / 調布",
      areaLookupBtn: "検索",
      areaLookingUp: "検索中…",
      areaPrivacyCue: "番地は自動除去",
      areaPiiStripped: "番地を自動除去",
      areaSearchingOverlay: "避難所・給水拠点を検索中…",
      areaSearchingSubFormat:
        "「{query}」の避難所・給水拠点を調べています",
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
      rateLimitPresetHint:
        "上のプリセットからエリアを選べば、このまま体験できます。",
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
      stepATitle: "1人1日あたり、水は何L必要と思いますか？",
      stepASub:
        "まずは感覚で選んでみてください。ゲーム終了後に公式目安と答え合わせします。",
      waterPerDayUnit: "/人・日",
      waterSub1: "500ml × 2本",
      waterSub2: "2Lボトル 1本",
      waterSub3: "2Lボトル 1.5本",
      waterTotalHintFormat: "世帯{people}人×3日: {total}L",
      stepBTitle: "家族・条件を選ぶ",
      adultsLabel: "大人",
      adultsRange: "1〜4人",
      adultsMinusAria: "大人を減らす",
      adultsPlusAria: "大人を増やす",
      childrenLabel: "子ども",
      childrenRange: "0〜4人",
      childrenMinusAria: "子どもを減らす",
      childrenPlusAria: "子どもを増やす",
      attrInfant: "乳幼児あり（おむつ・ミルク）",
      attrMeds: "常備薬・持病あり",
      attrCar: "車あり",
      stepCTitle: "いま家にある備えの量を選ぶ",
      stepCSub:
        "現在の自宅の状況に近いものをそれぞれ選んでください。足りるかどうかはゲームで検証します。",
      resetStockBtn: "初期値に戻す",
      resetStockToast: "初期値に戻しました",
      fixBannerTitle: "前回の結果で不足していた項目を強調表示しています",
      missingHighlight: "不足",
      startGameFooterNote:
        "選んだ備えのまま、真冬・停電・断水の72時間をシミュレーションします。",
      startChallenge: "この備えで72時間ゲームを始める",
      stockCards: {
        water: {
          cat: "水",
          title: "飲料水（世帯合計）",
          sub: "いま家にあるペットボトル水などの合計量",
        },
        foodMeals: {
          cat: "食料・医療",
          titleBase: "非常食",
          titleInfantSuffix: "・ミルク・離乳食",
          titleMedsSuffix: "・常備薬",
          sub: "火を使わず食べられる食品の合計食数（世帯合計）",
        },
        toilets: {
          cat: "衛生",
          title: "簡易トイレ＋防臭袋",
          sub: "断水時に水洗トイレが使えない間の備え",
          noneLabel: "なし",
          unitSuffix: "回分",
        },
        diapers: {
          cat: "乳幼児",
          title: "おむつ（普段のストック含む）",
          subActive: "いま家にあるおむつの枚数（普段用でOK）",
          subDisabled: "「乳幼児あり」がOFFのため対象外",
          unitSuffix: "枚",
        },
        power: {
          cat: "電力・明かり",
          title: "モバイルバッテリー・明かり",
          sub: "バッテリー容量と明かり（ランタン等）をそれぞれ選択",
          capNone: "容量なし",
          cap10k: "1万mAh",
          cap20k: "2万mAh以上",
          lightLabel: "明かり（LEDランタン・懐中電灯）あり",
        },
        gasCans: {
          cat: "熱源・調理",
          title: "カセットコンロ・ボンベ",
          sub: "湯沸かしや温かい食事のためのガスボンベ本数",
          noneLabel: "なし",
          unitSuffix: "本",
        },
        warmthLevel: {
          cat: "防寒",
          title: "真冬の防寒具",
          sub: "停電で暖房が止まった夜をしのぐ装備",
          opt0: "毛布のみ",
          opt1: "+カイロ",
          opt2: "+アルミシート",
          opt3: "室内テント+一式",
        },
        neighborLevel: {
          cat: "地域連携",
          title: "ご近所との助け合い",
          sub: "災害時の安否確認や給水の協力関係",
          opt0: "特になし",
          opt1: "顔見知り",
          opt2: "連絡先あり",
          opt3: "協力約束あり",
        },
      },
    },
    play: {
      hourLabel: "",
      turnLabel: "ターン",
      resetBtn: "リセット",
      editDeckBtn: "備え調整",
      remWaterLabel: "残り水",
      remToiletLabel: "残りトイレ",
      gaugesHeading: "生存ゲージ",
      startBadge: "地震発生",
      startTitle: "72時間サバイバル開始",
      endedFailedBadge: "アウト",
      endedVictoryBadge: "72時間達成",
      scenarioTargetPrefix: "目安",
      beyond72hLabel: "72時間以降",
      officialContextLabel: "公式想定",
      selectHint: "このターンの行動を選んで進んでください",
      confirmChoiceBtn: "選択肢 {choice} で進む",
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
      requiresStockLabels: {
        gasCans: "カセットコンロ（ボンベ1本以上）",
        warmthLevel: "アルミシート・室内テント",
        toiletUses: "簡易トイレ（10回分以上）",
        neighborLevel: "ご近所との協力約束",
      },
      lightReadyChip: "明かりあり：スマホ電池を温存",
      lightMissingChip: "明かりなし：スマホライト使用で電力が急減",
      turn4NoCarChoiceA: "バッテリー節約＋室内テントでしのぐ",
      turn4NoCarNoteA: "※防災情報の確認時以外は省電力モードを活用",
      turn4NoCarChoiceB: "明かり・スマホをバッテリーで使い続ける",
      turn4NoCarWarningB: "夜間の連続消費で支援到達前の電池残量が厳しくなります",
      turnHistory: "履歴",
      locationHome: "在宅避難",
      locationShelter: "避難所滞在中",
      movesToShelterTag: "→ 避難所へ移動",
      returnsHomeTag: "→ 自宅へ戻る",
      phase: {
        0: "発災と夕暮れ",
        1: "1日目の深夜",
        2: "トイレ・衛生危機",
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
          prompt: "余震の中、電気・ガス・水道が停止。防寒と夕食の確保が必要です。",
          choiceA: "カセットコンロで温かい食事・お湯を用意",
          noteA: "※室内では一酸化炭素中毒を防ぐため定期換気",
          choiceB: "暗い中で乾き物のみ",
          choiceC: "モバイルバッテリーでUSB保温・ライトを多用する",
        },
        1: {
          title: "真冬1日目の夜",
          prompt: "室内{temp}℃付近。暖房なしで厳しい冷え込みが続きます。",
          choiceA: "室内テント＋アルミシートで1室に集まる",
          noteA: "※結露や冷え込みに備え床からの断熱を優先",
          choiceB: "普段の布団・毛布だけ重ねる",
          choiceC: "{shelter}へ徒歩避難（{walk}分）",
        },
        2: {
          title: "トイレ停止",
          prompt: "断水が継続し、水洗トイレが使えません。",
          choiceA: "簡易トイレ＋防臭袋で衛生を保つ",
          noteA: "※使用後は防臭袋を密閉し、ゴミは屋外の指定場所へ",
          choiceB: "ゴミ袋と新聞紙で代用",
          choiceC: "{shelter}へ避難して仮設トイレを使う（{walk}分）",
        },
        3: {
          title: "応急給水が開始",
          prompt: "{water}（徒歩{walk}分）。寒さの中で長い列ができています。",
          choiceA: "ご近所と交代で分担給水",
          noteA: "※持ち歩くのは必要量に絞り、連絡時間だけ共有",
          choiceB: "家族だけで給水所へ往復",
          choiceC: "在宅で残りの水を節約",
        },
        4: {
          title: "2日目の夜・電池低下",
          prompt: "スマホ20%、外気{temp}℃。最後の夜を越す準備です。",
          choiceA: "日中車充電＋夜はテント",
          noteA: "※車での充電時は排気口周辺が塞がっていないか確認",
          choiceB: "一晩中、車の暖房",
          warningB:
            "CO中毒・燃料枯渇・エコノミークラス症候群に注意：排気口確認と換気・間欠運転",
          choiceC: "電源オフで我慢",
          warningC:
            "情報遮断と暗闇で不安と寒さの負担が増大",
        },
        5: {
          title: "支援まであと12時間",
          prompt: "余震が続く中、支援物資の配給開始まであと少し。",
          choiceA: "ご近所と安否・支援情報を確認し合う",
          noteA: "※支援開始時刻や集合場所を確認し、無理な単独外出を避ける",
          choiceB: "静かに耐える",
          warningB:
            "余震と疲労が重なり、体調・電池の消耗が増大",
          choiceC: "{shelter}へ早めに並ぶ",
        },
      },
      shelterTurn: {
        2: {
          title: "避難所のトイレ長蛇の列",
          prompt: "{shelter}は仮設トイレ不足で長蛇の列。",
          choiceA: "持参の簡易トイレ＋防臭袋で対応",
          noteA: "※使用後は防臭袋を密閉し、指定の収集場所へ",
          choiceB: "仮設トイレの列に並び続ける",
          choiceC: "自宅の安全を確認し在宅避難へ戻る（{walk}分）",
        },
        3: {
          title: "避難所の配給水不足",
          prompt: "{shelter}の配給は1人少量制限。{water}の給水車も大行列。",
          choiceA: "ご近所と連携し{water}で分担給水",
          noteA: "※個人情報は送らず連絡時間と持ち帰り量だけ共有",
          choiceB: "避難所の配給列に並び続ける",
          choiceC: "列を諦め配給の少量のみで我慢する",
        },
        4: {
          title: "避難所2日目の夜・体育館の底冷え",
          prompt: "体育館は{temp}℃級の底冷え。電源は満員で充電できません。",
          choiceA: "持参テントで仕切り＋バッテリー節約運用",
          noteA: "※避難所では周囲の通路を塞がない位置に設置",
          choiceB: "共有コンセントに並び毛布だけで夜を明かす",
          warningB:
            "床からの冷えと混雑で体調悪化・衛生消耗のリスク上昇",
          choiceC: "寒い廊下・玄関で過ごす",
          warningC:
            "すきま風と底冷えにより低体温リスクが急上昇",
        },
        5: {
          title: "避難所生活の疲労ピーク（残り12時間）",
          prompt: "発災3日目の{shelter}。物資到着まであと少しです。",
          choiceA: "ご近所と交代で配給情報を確認する",
          noteA: "※情報確認と待機を分担し、無理な単独行動を避ける",
          choiceB: "物資配給の列に早朝から並ぶ",
          warningB:
            "長時間の待機で体力を消耗し、電池・保温ロスが増加",
          choiceC: "自宅の安全を確認し在宅避難へ戻る（{walk}分）",
        },
      },
      outcome: {
        failedBadge: "時間目でアウト",
        survivedBadge: "72時間サバイバル達成",
        rankLabel: "ランク",
        rootCauseLabel: "原因",
        waterRevealPrefix: "水の予想（A）",
        waterRevealFormat:
          "1人1日 {guess}L → 公式目安は 1人1日 3L（{people}人×3日で計 {total}L）です。",
        deficitsHeading: "プラスでこれだけ必要です（全{count}項目）",
        deficitCurrentLabel: "現在",
        deficitTargetLabel: "72時間の目安",
        allStockReadyNote: "主要な8品目はすべて72時間の目安を満たしています。",
        coSafetyLabel: "安全メモ:",
        coSafetyBody:
          "室内テント内でカセットコンロは使用しないでください（一酸化炭素中毒防止のため必ず換気）。",
        readyForPlanNote:
          "プラスで準備するものと、個人情報をサーバーへ送信しない冷蔵庫カードにすぐ反映できます。",
        fixAndRetry: "備えを変えてもう一度プレイ",
        goToPlan: "3. 対策 & カードを見る",
        goToPlanDirect: "3. 対策 & カードを見る",
        retrySame: "もう一度やり直す",
        savedRunNote: "保存済",
        familyNoteLabel: "状況",
        familyNote: {
          homeStrong:
            "在宅で温かさと衛生を保ち、余震が続く中でも余裕をもって72時間を乗り切れました。",
          homeTight:
            "在宅で72時間を乗り切りましたが、暗闇や寒さで消耗が大きい状況でした。",
          shelterWin:
            "避難所で完走しましたが、体育館の冷えと混雑は大きな負担です。",
          failed:
            "支援到達前に、寒さ・衛生・水・電力のいずれかで安全維持が限界に達しました。",
        },
        cause: {
          sanitation: "簡易トイレや衛生用品が不足し、生活環境を維持できなくなりました。",
          warmth: "真冬の冷え込みに耐えられず、防寒が限界に達しました。",
          water: "飲料水や食料が底をつき、在宅避難の継続が困難になりました。",
          power: "電力と明かりが尽き、連絡・情報収集ができなくなりました。",
        },
        shelterCause: {
          sanitation: "避難所のトイレ混雑と衛生用品不足で衛生環境を維持できなくなりました。",
          warmth: "避難移動と体育館の底冷えに対し、防寒・テント装備が不足しました。",
          water: "避難所の配給制限により飲料・食事用の水が枯渇しました。",
          power: "避難所の電源満員で充電できず、支援到着前に電力が尽きました。",
        },
      },
    },
    plan: {
      title: "対策 & 冷蔵庫カード",
      noWinBadge: "目安",
      rankBadge: "ランク",
      scenarioBannerLabel: "想定災害",
      scalingNotePrefix: "公式目安",
      cardScenarioLabel: "想定災害",
      savePlanBtn: "保存",
      savingBtn: "保存中…",
      savedBadge: "保存済",
      syncLoadingBadge: "読込中…",
      syncSavingBadge: "同期中…",
      syncSavedBadge: "自動保存済",
      syncUnsavedBadge: "未保存",
      syncErrorBadge: "同期失敗",
      saveDisabledHint: "保存済みの状態です",
      saveFailed: "保存に失敗しました。再試行してください。",
      signInToSave: "ログインして保存",
      shoppingHeading: "1. プラスで準備するもの（不足分）",
      shoppingSub:
        "選んだ現在の備えから、72時間乗り切るために追加で必要な量を算出しています。",
      shoppingEmpty:
        "72時間に必要な主要な備えはすべて揃っています。下のチェック項目と冷蔵庫カードを確認してください。",
      gapCurrentLabel: "現在",
      gapTargetLabel: "72時間の目安",
      supplementalHeading: "2. あわせて用意・確認しておきたいこと",
      supplementalSub: "あると困らない生活用品と事前の約束",
      carTipsHeading: "車があるご家庭の備え",
      carOnBadge: "車あり",
      carOffBadge: "車なし",
      carTip1Title: "ガソリン常時半分以上",
      carTip1Body: "をキープ（停電時の充電源・一時退避先として活用）。",
      carTip2Title: "シガーソケットUSB充電器",
      carTip2Body: "を車内に常備しておくとスマホ充電の保険になる。",
      carTip3Title: "真冬の車中泊注意",
      carTip3Body:
        "積雪時のマフラー詰まりによる一酸化炭素（CO）中毒と、エコノミークラス症候群（水分補給・足の運動）に注意。",
      carOffHint:
        "「1. 備えを選ぶ」で「車あり」をONにすると、車載充電や車中泊時の注意点が表示されます。",
      shareHeading: "3. ご近所との共有リンク",
      sharedLabel: "公開",
      neverSharedLabel: "非公開",
      sharedItems: ["避難所", "給水", "役割", "リスト"],
      neverSharedItems: ["備蓄詳細", "メール", "印刷入力"],
      buddyRoleLabel: "ご近所との助け合い役割",
      buddyRoleHint:
        "定型プリセットから選択のみ。自由記述の個人メモはサーバーに保存しません。",
      generateShareBtn: "リンク発行",
      copyShareBtn: "コピー",
      copiedBadge: "コピー済",
      revokeShareBtn: "無効化",
      openShareBtn: "開く",
      shareActiveBadge: "共有中",
      shareDisabledBadge: "無効",
      demoShareBtn: "共有ビューのサンプルを見る（デモ）",
      // Backed by PostgreSQL 17 RLS + SECURITY DEFINER RPC public.get_buddy_plan(p_token uuid)
      // with zero anon grant on public.household_plans. Keep user-facing UI free of DB jargon.
      demoModalTitle: "ご近所共有ビュー サンプル",
      demoBanner:
        "デモ表示・ログイン不要｜共有相手に表示されるのは以下の最小項目のみです",
      demoBlockedTitle: "共有先には表示されない非公開項目",
      demoBlockedNotes: "世帯人数・備蓄量・チェック状況（本人のみ閲覧可能）",
      demoBlockedAccount:
        "メールアドレス・アカウント情報（共有リンクからは非公開）",
      demoBlockedLocal:
        "冷蔵庫カードの集合場所・自宅メモ・電話・アレルギー（ブラウザ内のみ・サーバー非送信）",
      demoRedactedTag: "非公開（遮断済）",
      demoCloseBtn: "閉じる",
      printHeading: "4. 家族の防災カード（冷蔵庫貼り付け用）",
      zeroServerBadge: "ブラウザ内のみ・サーバー非送信",
      localMeetingPlaceLabel: "家族がバラバラな時の集合場所",
      localMeetingPlacePlaceholder: "例：〇〇小の正門前（第2候補：〇〇公園）",
      localStreetLabel: "自宅メモ",
      localStreetPlaceholder: "送信されません",
      localPhoneLabel: "緊急連絡先",
      localPhonePlaceholder: "090-XXXX-XXXX",
      localAllergiesLabel: "アレルギー・常備薬",
      localAllergiesPlaceholder: "例：卵アレルギー・常用薬あり",
      medsCardHint: "お薬手帳コピーを同梱",
      printBtn: "印刷 / PDF",
      cardTitle: "SURVIVE72 — 家族の防災カード",
      cardSubtitlePrefix: "真冬地震 72時間在宅避難プラン",
      cardLocalOnlyTag: "ブラウザ内作成｜サーバー非送信",
      cardShelter: "指定避難所",
      cardWater: "応急給水拠点",
      cardChecklistHeadingFormat: "72時間の備えチェック（{count}項目）",
      cardBuddyRole: "ご近所との助け合い役割",
      cardCoSafetyLabel: "安全注意:",
      cardCoSafetyBody:
        "室内テント内でカセットコンロは使用しないこと（一酸化炭素中毒防止・必ず換気）。",
      cardCarSafetyAddon:
        " 車中泊時は積雪によるマフラー詰まり・エコノミークラス症候群に注意。",
      cardContacts: "家族の集合場所・連絡先メモ（ブラウザ内のみ）",
      cardFooter:
        "Survive72 でブラウザ内作成（番地や連絡先等はサーバーに送信されません）",
    },
    share: {
      badge: "ご近所共有",
      title: "集合・防災プラン",
      shelterLabel: "集合避難所",
      waterLabel: "給水拠点",
      winterLabel: "冬季最低気温",
      walkLabel: "分",
      buddyRoleLabel: "ご近所との助け合い役割",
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
      verifyTitle: "メール確認のお願い",
      forgotTitle: "パスワード再設定",
      tabSignIn: "ログイン",
      tabSignUp: "新規登録",
      nameLabel: "お名前",
      emailLabel: "メールアドレス",
      passwordLabel: "パスワード（8文字以上）",
      showPasswordAria: "パスワードを表示",
      hidePasswordAria: "パスワードを隠す",
      submitSignIn: "ログイン",
      submitSignUp: "アカウント作成",
      submitForgot: "再設定メールを送信",
      submitting: "処理中…",
      forgotPasswordLink: "パスワードをお忘れですか？",
      forgotDesc: "登録済みのメールアドレスへ再設定リンクを送信します。",
      forgotSentNotice:
        "該当するアカウントがある場合、再設定メールを送信しました。迷惑メールフォルダもご確認ください。",
      verifyPendingBody:
        "ログイン前に、送信されたメール内の確認リンクを開いてください。",
      verifyEmailLangNote:
        "※確認メールは英語で送信されます。届かない場合は迷惑メールフォルダをご確認ください。",
      resendBtn: "確認メールを再送",
      resendCooldownFormat: "{seconds}秒後に再送可能",
      resendSentNotice: "確認メールの再送をリクエストしました。",
      backToSignIn: "ログイン画面に戻る",
      guestNote: "プレイ・印刷はログイン不要",
      closeLabel: "ログイン画面を閉じる",
      verifiedPageTitle: "メール確認が完了しました",
      verifiedPageDesc:
        "メールアドレスの確認が完了しました。ログインして計画を自動同期できます。",
      verifiedSignedInDesc:
        "メールアドレスの確認が完了し、ログイン済みです。",
      verifiedGoPlan: "3. 対策 & カードを開く",
      verifiedGoHome: "1. 備えを選ぶへ戻る",
      verifiedSignInBtn: "ログイン",
      resetTitle: "新しいパスワードを設定",
      resetDesc: "8文字以上の新しいパスワードを入力してください。",
      resetNewPasswordLabel: "新しいパスワード（8文字以上）",
      resetSubmitBtn: "パスワードを更新",
      resetSuccessTitle: "パスワードを更新しました",
      resetSuccessDesc: "新しいパスワードでログインできます。",
      resetMissingTokenTitle: "再設定リンクが無効です",
      resetMissingTokenDesc:
        "メール内のリンクから再度アクセスするか、ログイン画面から再設定メールを再送してください。",
      resetOpenSignInBtn: "ログイン",
      errors: {
        invalidCreds: "メールまたはパスワードが違います。",
        passwordShort: "8文字以上で入力してください。",
        userExists: "登録済みのメールアドレスです。",
        emailNotVerified:
          "ログイン前にメールアドレスの確認を完了してください。",
        rateLimitedFormat:
          "リクエストが集中しています。{seconds}秒後にお試しください。",
        invalidToken: "この再設定リンクは無効か、すでに使用済みです。",
        tokenExpired: "再設定リンクの有効期限が切れています。再度送信してください。",
        invalidCallback: "確認後のリダイレクト先URLが許可されていません。",
        unreachable: "接続できません。",
        generic: "認証に失敗しました。",
      },
    },
    account: {
      openAccountAria: "アカウント設定を開く",
      modalTitle: "アカウント",
      closeLabel: "アカウント設定を閉じる",
      signedInAsLabel: "ログイン中",
      signOutBtn: "ログアウト",
      dangerHeading: "アカウント削除",
      dangerDesc:
        "アカウント、保存済みの計画、発行済みの共有リンク、実行履歴がすべて完全に削除されます。元に戻すことはできません。",
      deleteStartBtn: "アカウントを削除…",
      confirmTitle: "アカウント削除の確認",
      confirmWarning:
        "アカウント、保存済みの計画、発行済みの共有リンク、実行履歴がすべて完全に削除され、元に戻せません。",
      currentPasswordLabel: "現在のパスワード",
      cancelBtn: "キャンセル",
      confirmDeleteBtn: "完全に削除する",
      deletingBtn: "削除中…",
      deletedBanner: "アカウントと保存データを完全に削除しました。",
      dismissBannerAria: "削除完了の通知を閉じる",
      errors: {
        passwordRequired: "現在のパスワードを入力してください。",
        invalidPassword: "パスワードが違います。もう一度ご確認ください。",
        unauthorized: "セッションの有効期限が切れました。再度ログインしてください。",
        rateLimitedFormat:
          "リクエストが集中しています。{seconds}秒後にお試しください。",
        unreachable: "接続できませんでした。もう一度お試しください。",
        generic: "アカウントを削除できませんでした。",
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
