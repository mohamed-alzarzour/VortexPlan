import type { Language, PlanCategory, PlanPriority, PlanStatus } from "@/types/vortex";

export interface TranslationDict {
  appName: string;
  tagline: string;
  nav: {
    vortex: string;
    todo: string;
    calendar: string;
    timeline: string;
    settings: string;
  };
  actions: {
    newPlan: string;
    quickTodo: string;
    save: string;
    create: string;
    update: string;
    cancel: string;
    delete: string;
    edit: string;
    close: string;
    scheduleOnVortex: string;
    markDone: string;
    reopen: string;
    resetView: string;
    backToNow: string;
    loadDemo: string;
    clearAll: string;
    exportJson: string;
    importJson: string;
    addNote: string;
    addLink: string;
  };
  vortex: {
    mode2d: string;
    mode3d: string;
    modeBlocks: string;
    blocksHint: string;
    now: string;
    futureCenter: string;
    daysSpan: string;
    dayUnit: string;
    daysUnit: string;
    hoursAhead: string;
    timeScrub: string;
    liveNow: string;
    clickToSchedule: string;
    dragToOrbit: string;
    zoomHint: string;
    emptyVortex: string;
    multitaskBadge: string;
    dayLabel: string;
    today: string;
    tomorrow: string;
    activePlans: string;
    overlapCount: string;
    focusNext: string;
    noUpcoming: string;
  };
  modal: {
    createTitle: string;
    editTitle: string;
    titleLabel: string;
    titlePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    scheduleToggle: string;
    scheduleHint: string;
    modeBlock: string;
    modeReminder: string;
    modeUnscheduled: string;
    reminderTime: string;
    reminderBadge: string;
    startTime: string;
    endTime: string;
    quickDuration: string;
    category: string;
    priority: string;
    color: string;
    invalidTimeRange: string;
    titleRequired: string;
  };
  conflict: {
    title: string;
    subtitle: string;
    question: string;
    overlapMinutes: string;
    allowMultitask: string;
    allowMultitaskDesc: string;
    autoShift: string;
    autoShiftDesc: string;
    shiftPreview: string;
    multitaskConfirmed: string;
    reviewBeforeSave: string;
  };
  todo: {
    title: string;
    subtitle: string;
    quickAddPlaceholder: string;
    add: string;
    inboxTab: string;
    scheduledTab: string;
    completedTab: string;
    allTab: string;
    unscheduledCount: string;
    emptyInbox: string;
    emptyList: string;
    filterPriority: string;
    allPriorities: string;
  };
  calendar: {
    title: string;
    subtitle: string;
    today: string;
    monthView: string;
    weekView: string;
    noPlansDay: string;
    addOnDay: string;
    plansCount: string;
    selectedDay: string;
    hoursPlanned: string;
    freeDay: string;
    weekdaysShort: [string, string, string, string, string, string, string];
  };
  timeline: {
    title: string;
    subtitle: string;
    empty: string;
    minutesShort: string;
    hoursShort: string;
    multitaskTag: string;
  };
  notesLinks: {
    panelTitle: string;
    notesTab: string;
    linksTab: string;
    notePlaceholder: string;
    linkTitlePlaceholder: string;
    linkUrlPlaceholder: string;
    emptyNotes: string;
    emptyLinks: string;
    addBookmark: string;
  };
  ai: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    thinking: string;
    listening: string;
    micStart: string;
    micStop: string;
    micUnsupported: string;
    undoBatch: string;
    undone: string;
    conflictNotice: string;
    tryExample: string;
    example1: string;
    example2: string;
    engineLocal: string;
    engineGemini: string;
    engineOpenai: string;
    engineHint: string;
    addedSummary: string;
    tapWhenDone: string;
    tapToSpeakAgain: string;
    micDenied: string;
    networkError: string;
    updatedSummary: string;
    deletedSummary: string;
    notesAdded: string;
    linksAdded: string;
    settingsUpdated: string;
    linksUpdated: string;
    notesUpdated: string;
    typeInstead: string;
    toggleVoice: string;
    askingLabel: string;
    autoListenOn: string;
    autoListenOff: string;
    memorySaved: string;
    memorySection: string;
    memoryDesc: string;
    memoryEnabled: string;
    memoryFactsCount: string;
    memoryHistoryCount: string;
    memoryEmpty: string;
    memoryClear: string;
    memoryPrivacyNote: string;
  };
  motivation: {
    todayProgress: string;
    streak: string;
    streakDays: string;
    completedToday: string;
    scheduledHours: string;
    lifePulse: string;
    secondsAlive: string;
    setBirthdateHint: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageSection: string;
    paletteSection: string;
    paletteDesc: string;
    paletteNoirDesc: string;
    paletteNordicDesc: string;
    paletteSwissDesc: string;
    appearanceSection: string;
    darkMode: string;
    lightMode: string;
    vortexSection: string;
    defaultViewMode: string;
    vortexDaysLabel: string;
    vortexDaysDesc: string;
    directionNote: string;
    motivationSection: string;
    birthdateLabel: string;
    birthdateDesc: string;
    storageSection: string;
    storageLocal: string;
    storageNeon: string;
    storageLocalDesc: string;
    storageNeonDesc: string;
    dataTools: string;
    confirmClear: string;
  };
  categories: Record<PlanCategory, string>;
  priorities: Record<PlanPriority, string>;
  statuses: Record<PlanStatus, string>;
  auth: {
    signIn: string;
    signUp: string;
    signOut: string;
    guestMode: string;
    continueAsGuest: string;
    openStudio: string;
    profile: string;
    adminPanel: string;
    backHome: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    welcomeBack: string;
    createYourAccount: string;
    authSubtitle: string;
    switchToSignUp: string;
    switchToSignIn: string;
    bannedError: string;
    invalidCreds: string;
    emailExists: string;
    guestBadge: string;
    signedInAs: string;
    checkEmailTitle: string;
    checkEmailDesc: string;
    notVerifiedError: string;
    resendVerification: string;
    verificationResent: string;
    devVerifyHint: string;
    devVerifyBtn: string;
    verifyingTitle: string;
    verifiedSuccessTitle: string;
    verifiedSuccessDesc: string;
    verifyFailedTitle: string;
    verifyFailedDesc: string;
  };
  profile: {
    title: string;
    subtitle: string;
    avatarSection: string;
    uploadPhoto: string;
    removePhoto: string;
    avatarHint: string;
    personalSection: string;
    birthdateLabel: string;
    birthdateDesc: string;
    saveProfile: string;
    profileSaved: string;
    emailChangedVerify: string;
    verifiedBadge: string;
    unverifiedBadge: string;
    securitySection: string;
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    changePassword: string;
    passwordChanged: string;
    passwordMismatch: string;
    wrongCurrentPassword: string;
  };
  byok: {
    sectionTitle: string;
    sectionDesc: string;
    connectedBadge: string;
    notSetBadge: string;
    inputPlaceholder: string;
    saveKey: string;
    removeKey: string;
    savedNotice: string;
    getFreeKey: string;
    overlayTitle: string;
    overlayDesc: string;
    openSettingsBtn: string;
    guestNote: string;
    accountNote: string;
    invalidKeyError: string;
  };
  landing: {
    heroBadge: string;
    heroTitle: string;
    heroTitleAccent: string;
    heroSubtitle: string;
    ctaPrimary: string;
    ctaGuest: string;
    featuresNav: string;
    aboutNav: string;
    featuresTitle: string;
    featuresSubtitle: string;
    f1Title: string;
    f1Desc: string;
    f2Title: string;
    f2Desc: string;
    f3Title: string;
    f3Desc: string;
    f4Title: string;
    f4Desc: string;
    aboutTag: string;
    aboutTitle: string;
    websiteBtn: string;
    contactBtn: string;
    freeForeverNote: string;
  };
  admin: {
    title: string;
    subtitle: string;
    privacyBanner: string;
    totalUsers: string;
    activeUsers: string;
    bannedUsers: string;
    searchPlaceholder: string;
    colUser: string;
    colRole: string;
    colStatus: string;
    colJoined: string;
    colLastLogin: string;
    colActions: string;
    statusActive: string;
    statusBanned: string;
    roleAdmin: string;
    roleUser: string;
    resetPassword: string;
    banUser: string;
    unbanUser: string;
    deleteUser: string;
    newPasswordLabel: string;
    banReasonLabel: string;
    banReasonPlaceholder: string;
    confirmDeleteUser: string;
    passwordUpdated: string;
    noUsersFound: string;
    never: string;
  };
}

const en: TranslationDict = {
  appName: "VortexPlan",
  tagline: "Time flows inward — see your future in a vortex",
  nav: {
    vortex: "Vortex",
    todo: "To-Do",
    calendar: "Calendar",
    timeline: "Timeline",
    settings: "Settings",
  },
  actions: {
    newPlan: "New Plan",
    quickTodo: "Quick To-Do",
    save: "Save",
    create: "Create Plan",
    update: "Save Changes",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    close: "Close",
    scheduleOnVortex: "Place on Vortex",
    markDone: "Complete",
    reopen: "Reopen",
    resetView: "Reset View",
    backToNow: "Back to Now",
    loadDemo: "Load Sample Plans",
    clearAll: "Clear All Data",
    exportJson: "Export JSON",
    importJson: "Import JSON",
    addNote: "Add Note",
    addLink: "Add Link",
  },
  vortex: {
    mode2d: "2D Vortex",
    mode3d: "3D Vortex",
    modeBlocks: "Blocks",
    blocksHint: "Drag across 30m squares to paint a plan • Click any block to edit",
    now: "NOW",
    futureCenter: "Future",
    daysSpan: "Horizon",
    dayUnit: "day",
    daysUnit: "days",
    hoursAhead: "hrs ahead",
    timeScrub: "Time Peek",
    liveNow: "Live",
    clickToSchedule: "Click empty track to schedule • Scroll to zoom",
    dragToOrbit: "Drag to orbit • Scroll to zoom • Click arcs to edit",
    zoomHint: "Zoom",
    emptyVortex: "Your vortex is clear — click + or click the track to plan",
    multitaskBadge: "Parallel",
    dayLabel: "Day",
    today: "Today",
    tomorrow: "Tomorrow",
    activePlans: "Scheduled",
    overlapCount: "Parallel",
    focusNext: "Up Next",
    noUpcoming: "Free time ahead",
  },
  modal: {
    createTitle: "Create Plan",
    editTitle: "Edit Plan",
    titleLabel: "Mission / Plan Title",
    titlePlaceholder: "Deep work, Gym session, Client call...",
    descriptionLabel: "Notes & Details",
    descriptionPlaceholder: "Optional notes, checklist, or links...",
    scheduleToggle: "Schedule on Vortex Timeline",
    scheduleHint: "Choose a time block, a single-point reminder pin, or an unscheduled To-Do",
    modeBlock: "Time Block",
    modeReminder: "Reminder Pin",
    modeUnscheduled: "To-Do",
    reminderTime: "Reminder Time",
    reminderBadge: "Reminder",
    startTime: "Start Time",
    endTime: "End Time",
    quickDuration: "Quick Duration",
    category: "Category",
    priority: "Priority",
    color: "Vortex Segment Color",
    invalidTimeRange: "End time must be after start time.",
    titleRequired: "Please enter a title for your plan.",
  },
  conflict: {
    title: "Time Conflict Detected",
    subtitle: "You already have a mission planned during this slot:",
    question: "Can you handle both at the same time (multitask), or do they conflict?",
    overlapMinutes: "min overlap",
    allowMultitask: "Yes, Do Both (Parallel)",
    allowMultitaskDesc: "Splits the vortex track into parallel colored lanes",
    autoShift: "Shift to Next Free Slot",
    autoShiftDesc: "Automatically moves this plan to the earliest open gap",
    shiftPreview: "Suggested slot",
    multitaskConfirmed: "Multitasking confirmed — both plans will appear side-by-side on the vortex.",
    reviewBeforeSave: "Choose how to resolve the overlap above before saving.",
  },
  todo: {
    title: "To-Do List",
    subtitle: "Capture ideas fast, then place them on your Vortex when ready",
    quickAddPlaceholder: "Add a quick task to your inbox...",
    add: "Add",
    inboxTab: "Unscheduled",
    scheduledTab: "Scheduled",
    completedTab: "Completed",
    allTab: "All",
    unscheduledCount: "unscheduled",
    emptyInbox: "Inbox is empty! Add tasks above or create a scheduled plan.",
    emptyList: "No tasks match this filter.",
    filterPriority: "Priority",
    allPriorities: "All",
  },
  calendar: {
    title: "Calendar",
    subtitle: "Orbital overview of every day's flow",
    today: "Today",
    monthView: "Month",
    weekView: "Week",
    noPlansDay: "Open space — nothing scheduled yet.",
    addOnDay: "Schedule on This Day",
    plansCount: "plans",
    selectedDay: "Day Focus",
    hoursPlanned: "hrs planned",
    freeDay: "Clear day",
    weekdaysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  timeline: {
    title: "Timeline",
    subtitle: "Chronological day-by-day stream of your upcoming missions",
    empty: "No scheduled plans yet. Create one to see your timeline flow.",
    minutesShort: "m",
    hoursShort: "h",
    multitaskTag: "Multitask",
  },
  notesLinks: {
    panelTitle: "Notes & Links",
    notesTab: "Notes",
    linksTab: "Links",
    notePlaceholder: "Jot down a quick note...",
    linkTitlePlaceholder: "Bookmark name",
    linkUrlPlaceholder: "https://...",
    emptyNotes: "No notes yet — write one above.",
    emptyLinks: "Tap + to add your first bookmark.",
    addBookmark: "Add Bookmark",
  },
  ai: {
    buttonLabel: "Voice AI",
    title: "Vortex Voice AI",
    subtitle: "Just speak naturally — Gemini listens directly and schedules your Vortex.",
    placeholder: "Type a quick plan or reminder...",
    send: "Plan It",
    thinking: "Understanding your voice...",
    listening: "Listening — speak naturally...",
    micStart: "Tap the orb to speak",
    micStop: "Stop & send",
    micUnsupported: "Microphone recording is not supported in this browser.",
    undoBatch: "Undo",
    undone: "Removed",
    conflictNotice: "Overlaps existing plan",
    tryExample: "Try saying:",
    example1:
      "Tomorrow at 7:00 AM I have a meeting for 2 hours. After that I must go to the supermarket and buy chicken, vegetables, rice. Remind me at 5:00 PM to open my game, I have an event to attend. Remind me to sleep at 9:00 PM, and remind me after 3 days to check my mail.",
    example2:
      "Today at 6:00 PM gym for 1 hour. After that study session for 2 hours. Remind me tomorrow at 10:00 AM to call the client.",
    engineLocal: "Built-in Smart Engine",
    engineGemini: "Gemini Voice Connected",
    engineOpenai: "LLM Connected",
    engineHint: "Add GEMINI_API_KEY (free at Google AI Studio) or OPENAI_API_KEY in .env.local to upgrade to full LLM reasoning.",
    addedSummary: "Scheduled on Vortex",
    tapWhenDone: "Tap the orb or press Space when done",
    tapToSpeakAgain: "Tap the orb to speak again · Esc to close",
    micDenied: "Microphone access was denied — allow mic permission or use the keyboard button above.",
    networkError: "Couldn't reach Gemini right now — tap the orb to try again.",
    updatedSummary: "Updated",
    deletedSummary: "Removed",
    notesAdded: "Notes saved",
    linksAdded: "Links saved",
    settingsUpdated: "Settings updated",
    linksUpdated: "Links updated",
    notesUpdated: "Notes updated",
    typeInstead: "Type instead",
    toggleVoice: "Toggle spoken replies",
    askingLabel: "Voice AI is asking — answer naturally",
    autoListenOn: "Auto-listen after question: ON",
    autoListenOff: "Auto-listen after question: OFF",
    memorySaved: "Learned preference saved",
    memorySection: "Voice AI Memory & Learning",
    memoryDesc: "VortexPlan locally remembers your schedule habits and recent voice turns so Gemini gets smarter, faster, and more personal.",
    memoryEnabled: "Remember habits & recent voice turns",
    memoryFactsCount: "learned habits",
    memoryHistoryCount: "recent voice turns",
    memoryEmpty: "No learned habits yet — talk to Voice AI and it will naturally learn your routines.",
    memoryClear: "Clear AI Memory",
    memoryPrivacyNote: "Stored locally in your browser. Raw audio is never saved on disk — only compact text summaries & preferences.",
  },
  motivation: {
    todayProgress: "Today",
    streak: "Streak",
    streakDays: "d",
    completedToday: "Done Today",
    scheduledHours: "Planned",
    lifePulse: "Life Pulse",
    secondsAlive: "seconds lived — make every turn count",
    setBirthdateHint: "Optional birthdate in Settings enables live counter",
  },
  settings: {
    title: "Settings",
    subtitle: "Customize your visual theme, language, vortex horizon, and sync",
    languageSection: "Language",
    paletteSection: "Visual Identity Theme",
    paletteDesc: "Choose your preferred color world — each adapts smoothly across dark and light modes.",
    paletteNoirDesc: "Warm obsidian & solar amber luxury",
    paletteNordicDesc: "Deep oceanic ink & calm arctic teal",
    paletteSwissDesc: "Architectural graphite & signal vermilion",
    appearanceSection: "Appearance",
    darkMode: "Dark",
    lightMode: "Light",
    vortexSection: "Vortex Configuration",
    defaultViewMode: "Vortex Display Mode",
    vortexDaysLabel: "Vortex Horizon (Days)",
    vortexDaysDesc: "Controls how many 24-hour turns the spiral displays from NOW (outer edge) into the Future (center).",
    directionNote: "Direction: Outer edge = NOW → Inner center = Future",
    motivationSection: "Gentle Motivation & Future Options",
    birthdateLabel: "Birthdate (Optional — Age in Seconds)",
    birthdateDesc: "Shows a quiet mindfulness counter of seconds lived.",
    storageSection: "Database & Sync",
    storageLocal: "Local Browser Mode",
    storageNeon: "Neon PostgreSQL Connected",
    storageLocalDesc: "Saving instantly in your browser. Add DATABASE_URL from Neon Console to .env.local and run `npm run db:push` to enable free cloud Postgres sync.",
    storageNeonDesc: "Connected live to your Neon Serverless PostgreSQL database.",
    dataTools: "Backup & Sample Data",
    confirmClear: "Delete all plans, notes, and links? This cannot be undone.",
  },
  categories: {
    work: "Work",
    study: "Study",
    health: "Health",
    personal: "Personal",
    meeting: "Meeting",
    focus: "Deep Focus",
    break: "Rest & Break",
  },
  priorities: {
    low: "Low",
    medium: "Medium",
    high: "High",
    urgent: "Urgent",
  },
  statuses: {
    pending: "Scheduled",
    in_progress: "In Progress",
    completed: "Completed",
  },
  auth: {
    signIn: "Sign In",
    signUp: "Create Account",
    signOut: "Log Out",
    guestMode: "Guest Mode",
    continueAsGuest: "Continue as Guest",
    openStudio: "Open Studio",
    profile: "Profile",
    adminPanel: "Admin Panel",
    backHome: "Home",
    nameLabel: "Display Name",
    namePlaceholder: "Your name",
    emailLabel: "Email Address",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "At least 6 characters",
    welcomeBack: "Welcome back",
    createYourAccount: "Create your VortexPlan account",
    authSubtitle: "Sync your vortex timeline, notes, links, and Voice AI memory across devices.",
    switchToSignUp: "New here? Create an account",
    switchToSignIn: "Already have an account? Sign in",
    bannedError: "This account has been suspended by an administrator.",
    invalidCreds: "Invalid email or password.",
    emailExists: "An account with this email already exists.",
    guestBadge: "Guest",
    signedInAs: "Signed in as",
    checkEmailTitle: "Check your email to verify",
    checkEmailDesc: "We sent a verification link to your inbox. Click the link to activate your account and sign in.",
    notVerifiedError: "Please verify your email address before signing in.",
    resendVerification: "Resend verification link",
    verificationResent: "A fresh verification link has been sent.",
    devVerifyHint: "Local preview mode (no RESEND_API_KEY configured yet):",
    devVerifyBtn: "Open Verification Link Now",
    verifyingTitle: "Verifying your email...",
    verifiedSuccessTitle: "Email verified!",
    verifiedSuccessDesc: "Your VortexPlan account is active and signed in.",
    verifyFailedTitle: "Verification link expired or invalid",
    verifyFailedDesc: "Request a fresh verification link from the Sign In page.",
  },
  profile: {
    title: "Your Profile",
    subtitle: "Manage your photo, display name, email, birthdate, and account security.",
    avatarSection: "Profile Photo",
    uploadPhoto: "Upload Photo",
    removePhoto: "Remove",
    avatarHint: "PNG, JPG, or WebP — automatically cropped and optimized for fast sync.",
    personalSection: "Personal Details",
    birthdateLabel: "Birthdate (Life Pulse — Age in Seconds)",
    birthdateDesc: "Shows a quiet mindfulness counter of seconds lived.",
    saveProfile: "Save Profile",
    profileSaved: "Profile updated successfully.",
    emailChangedVerify: "Email updated — click the verification link sent to your new inbox to verify it.",
    verifiedBadge: "Verified",
    unverifiedBadge: "Unverified",
    securitySection: "Change Password",
    currentPassword: "Current Password",
    newPassword: "New Password",
    confirmPassword: "Confirm New Password",
    changePassword: "Update Password",
    passwordChanged: "Password changed successfully.",
    passwordMismatch: "New passwords do not match.",
    wrongCurrentPassword: "Current password is incorrect.",
  },
  byok: {
    sectionTitle: "Google Gemini API Key (Voice AI)",
    sectionDesc: "Connect your personal Google Gemini API key to power hands-free voice scheduling, smart Q&A, and habit learning.",
    connectedBadge: "Connected",
    notSetBadge: "Not Connected",
    inputPlaceholder: "Paste your AIza... Gemini API key",
    saveKey: "Save Key",
    removeKey: "Remove Key",
    savedNotice: "Gemini API key saved securely.",
    getFreeKey: "Get API Key (Google AI Studio)",
    overlayTitle: "Activate Voice AI with Your Gemini Key",
    overlayDesc: "Add your Google Gemini API key in Settings to unlock voice scheduling, smart follow-up questions, and timeline reminders.",
    openSettingsBtn: "Add Key in Settings",
    guestNote: "Guest mode: stored only inside this browser.",
    accountNote: "Encrypted with AES-256-GCM inside your private account.",
    invalidKeyError: "Your Gemini API key was rejected — please check or replace it in Settings.",
  },
  landing: {
    heroBadge: "Spatial Time Management · Voice-First AI",
    heroTitle: "See Your Future Flow",
    heroTitleAccent: "Inside a Living Vortex.",
    heroSubtitle: "Replace flat, stressful lists with a living spatial timeline. Map upcoming days onto a photorealistic 2D cyclone, a volumetric 3D helix, or a 30-minute block ribbon — orchestrated by interactive Voice AI.",
    ctaPrimary: "Launch VortexPlan",
    ctaGuest: "Explore as Guest",
    featuresNav: "Capabilities",
    aboutNav: "About",
    featuresTitle: "Engineered for Spatial Clarity",
    featuresSubtitle: "Switch effortlessly between perspectives — every plan, reminder pin, and overlap syncs in real time.",
    f1Title: "2D Cyclone & 3D Helix",
    f1Desc: "NOW anchors the outer edge while upcoming days spiral inward. Watch your schedule glow natively inside the storm.",
    f2Title: "Continuous Blocks Program",
    f2Desc: "Paint 30-minute blocks smoothly across AM, PM, and midnight boundaries in a single unbroken gesture.",
    f3Title: "Interactive Voice AI",
    f3Desc: "Speak naturally in English, Arabic, or Turkish. Asks clarifying questions when details are missing, drops point reminders, and learns your rhythm.",
    f4Title: "Private Sync & Parallel Lanes",
    f4Desc: "Live conflict detection splits multitasking plans side-by-side. Sign in to sync across devices or start immediately as a Guest.",
    aboutTag: "About the Architect",
    aboutTitle: "Built with Engineering Precision",
    websiteBtn: "moha5o.me",
    contactBtn: "Instagram",
    freeForeverNote: "Spatial 2D & 3D Vortex · Voice-First Gemini AI · EN / AR / TR · Dark & Light",
  },
  admin: {
    title: "Admin Console",
    subtitle: "Manage user accounts, password resets, and access status.",
    privacyBanner: "Privacy Guarantee: User schedules, notes, links, AI memory, and API keys are strictly private and never accessible here.",
    totalUsers: "Total Users",
    activeUsers: "Active",
    bannedUsers: "Banned",
    searchPlaceholder: "Search by name or email...",
    colUser: "User",
    colRole: "Role",
    colStatus: "Status",
    colJoined: "Joined",
    colLastLogin: "Last Login",
    colActions: "Actions",
    statusActive: "Active",
    statusBanned: "Banned",
    roleAdmin: "Admin",
    roleUser: "User",
    resetPassword: "Reset Password",
    banUser: "Ban",
    unbanUser: "Unban",
    deleteUser: "Delete",
    newPasswordLabel: "New Password (min 6 chars)",
    banReasonLabel: "Reason (optional)",
    banReasonPlaceholder: "Policy violation, spam...",
    confirmDeleteUser: "Permanently delete this account and all of its data?",
    passwordUpdated: "Password updated and old sessions revoked.",
    noUsersFound: "No accounts match your search.",
    never: "Never",
  },
};

const ar: TranslationDict = {
  appName: "VortexPlan",
  tagline: "الوقت ينساب نحو المركز — شاهد مستقبلك داخل الدوامة",
  nav: {
    vortex: "الدوامة",
    todo: "المهام",
    calendar: "التقويم",
    timeline: "الخط الزمني",
    settings: "الإعدادات",
  },
  actions: {
    newPlan: "خطة جديدة",
    quickTodo: "مهمة سريعة",
    save: "حفظ",
    create: "إنشاء الخطة",
    update: "حفظ التعديلات",
    cancel: "إلغاء",
    delete: "حذف",
    edit: "تعديل",
    close: "إغلاق",
    scheduleOnVortex: "جدولة على الدوامة",
    markDone: "إكمال",
    reopen: "إعادة فتح",
    resetView: "إعادة الضبط",
    backToNow: "العودة للآن",
    loadDemo: "تحميل خطط تجريبية",
    clearAll: "مسح جميع البيانات",
    exportJson: "تصدير JSON",
    importJson: "استيراد JSON",
    addNote: "إضافة ملاحظة",
    addLink: "إضافة رابط",
  },
  vortex: {
    mode2d: "دوامة 2D",
    mode3d: "دوامة 3D",
    modeBlocks: "البرنامج",
    blocksHint: "اسحب على مربعات الـ 30 دقيقة لتلوين خطة جديدة • اضغط على أي خطة للتعديل",
    now: "الآن",
    futureCenter: "المستقبل",
    daysSpan: "المدى",
    dayUnit: "يوم",
    daysUnit: "أيام",
    hoursAhead: "ساعة للأمام",
    timeScrub: "استعراض الزمن",
    liveNow: "مباشر",
    clickToSchedule: "اضغط على أي مكان فارغ بالدوامة للجدولة • مرّر للتكبير",
    dragToOrbit: "اسحب للتدوير • مرّر للتكبير • اضغط على أي قوس للتعديل",
    zoomHint: "تكبير",
    emptyVortex: "دوامتك فارغة حالياً — اضغط + أو انقر على المسار لإضافة خطة",
    multitaskBadge: "متوازي",
    dayLabel: "اليوم",
    today: "اليوم",
    tomorrow: "غداً",
    activePlans: "مجدولة",
    overlapCount: "متداخلة",
    focusNext: "المهمة القادمة",
    noUpcoming: "وقت فراغ قادم",
  },
  modal: {
    createTitle: "إضافة خطة جديدة",
    editTitle: "تعديل الخطة",
    titleLabel: "عنوان المهمة / الخطة",
    titlePlaceholder: "جلسة عمل عميق، نادي رياضي، دراسة...",
    descriptionLabel: "ملاحظات وتفاصيل",
    descriptionPlaceholder: "تفاصيل إضافية أو خطوات اختيارية...",
    scheduleToggle: "جدولة على الدوامة الزمنية",
    scheduleHint: "اختر فترة زمنية محددة، أو نقطة تذكير فقط على الخط الزمني، أو مهمة بدون وقت",
    modeBlock: "فترة زمنية",
    modeReminder: "تذكير فقط",
    modeUnscheduled: "مهمة To-Do",
    reminderTime: "وقت التذكير",
    reminderBadge: "تذكير",
    startTime: "وقت البداية",
    endTime: "وقت النهاية",
    quickDuration: "مدة سريعة",
    category: "التصنيف",
    priority: "الأولوية",
    color: "لون المقطع على الدوامة",
    invalidTimeRange: "يجب أن يكون وقت النهاية بعد وقت البداية.",
    titleRequired: "يرجى إدخال عنوان للخطة.",
  },
  conflict: {
    title: "تنبيه: يوجد تعارض زمني",
    subtitle: "لديك مهمة مخططة مسبقاً خلال هذا الوقت:",
    question: "هل هذا يتعارض فعلاً، أم يمكنك القيام بالمهمتين في نفس الوقت؟",
    overlapMinutes: "دقيقة تداخل",
    allowMultitask: "نعم، أستطيع عملهما معاً",
    allowMultitaskDesc: "ينقسم مسار الدوامة إلى خطين ملونين متوازيين",
    autoShift: "إزاحة لأقرب وقت فارغ",
    autoShiftDesc: "ينقل الخطة تلقائياً إلى أقرب فتحة زمنية متاحة",
    shiftPreview: "الوقت المقترح",
    multitaskConfirmed: "تم تفعيل التوازي — ستظهر المهمتان جنباً إلى جنب على الدوامة.",
    reviewBeforeSave: "اختر طريقة التعامل مع التعارض أعلاه قبل الحفظ.",
  },
  todo: {
    title: "قائمة المهام (To-Do)",
    subtitle: "دوّن مهامك بسرعة، ثم وزّعها على الدوامة عندما تكون جاهزاً",
    quickAddPlaceholder: "أضف مهمة سريعة إلى القائمة...",
    add: "إضافة",
    inboxTab: "غير مجدولة",
    scheduledTab: "مجدولة",
    completedTab: "مكتملة",
    allTab: "الكل",
    unscheduledCount: "غير مجدولة",
    emptyInbox: "القائمة فارغة! أضف مهمة بالأعلى أو أنشئ خطة مجدولة.",
    emptyList: "لا توجد مهام مطابقة لهذا الفلتر.",
    filterPriority: "الأولوية",
    allPriorities: "الكل",
  },
  calendar: {
    title: "التقويم",
    subtitle: "نظرة مدارية هادئة على تدفق أيامك",
    today: "اليوم",
    monthView: "شهري",
    weekView: "أسبوعي",
    noPlansDay: "يوم مفتوح — لا توجد خطط مجدولة بعد.",
    addOnDay: "جدولة خطة في هذا اليوم",
    plansCount: "خطط",
    selectedDay: "تفاصيل اليوم",
    hoursPlanned: "ساعة مخططة",
    freeDay: "يوم فارغ",
    weekdaysShort: ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"],
  },
  timeline: {
    title: "الخط الزمني",
    subtitle: "عرض تسلسلي يوم بيوم لجميع مهامك القادمة",
    empty: "لا توجد خطط مجدولة بعد. أضف أول خطة لرؤية التدفق الزمني.",
    minutesShort: "د",
    hoursShort: "س",
    multitaskTag: "تعدد مهام",
  },
  notesLinks: {
    panelTitle: "الملاحظات والروابط",
    notesTab: "الملاحظات",
    linksTab: "الروابط",
    notePlaceholder: "اكتب ملاحظة سريعة...",
    linkTitlePlaceholder: "اسم الرابط",
    linkUrlPlaceholder: "https://...",
    emptyNotes: "لا توجد ملاحظات بعد — أضف أول ملاحظة.",
    emptyLinks: "اضغط + لإضافة أول رابط.",
    addBookmark: "إضافة رابط",
  },
  ai: {
    buttonLabel: "الأمر الصوتي",
    title: "مساعد Vortex الصوتي",
    subtitle: "تحدّث بطبيعتك — Gemini يستمع لصوتك مباشرة ويجدول دوامتك تلقائياً.",
    placeholder: "اكتب خطة أو تذكيراً سريعاً...",
    send: "تنظيم",
    thinking: "جاري فهم صوتك وتنظيم الجدول...",
    listening: "أستمع لك — تكلّم بطبيعتك...",
    micStart: "اضغط الكرة وتحدث",
    micStop: "إيقاف وإرسال",
    micUnsupported: "تسجيل الصوت غير مدعوم في هذا المتصفح.",
    undoBatch: "تراجع",
    undone: "تم التراجع",
    conflictNotice: "يتداخل مع خطة موجودة",
    tryExample: "جرّب أن تقول:",
    example1:
      "بكرة الساعة 7 الصبح عندي اجتماع لمدة ساعتين. وبعدها أروح السوبرماركت وأشتري دجاج وخضار ورز. وذكرني الساعة 5 المساء أفتح اللعبة عندي حدث. وذكرني أنام الساعة 9 بالليل، وذكرني بعد 3 أيام أفحص الإيميل.",
    example2:
      "اليوم الساعة 6 المساء نادي رياضي لمدة ساعة. وبعدها دراسة لمدة ساعتين. وذكرني بكرة الساعة 10 الصبح أتصل بالعميل.",
    engineLocal: "المحرك الذكي المدمج",
    engineGemini: "متصل بـ Gemini الصوتي",
    engineOpenai: "متصل بموديل AI",
    engineHint: "أضف GEMINI_API_KEY (مجاني من Google AI Studio) أو OPENAI_API_KEY في .env.local لتفعيل الموديل السحابي الكامل.",
    addedSummary: "تمت الجدولة على الدوامة",
    tapWhenDone: "اضغط على الكرة أو زر Space عند الانتهاء",
    tapToSpeakAgain: "اضغط الكرة للتحدث مجدداً · Esc للإغلاق",
    micDenied: "تم رفض إذن الميكروفون — اسمح بالوصول أو استخدم زر لوحة المفاتيح بالأعلى.",
    networkError: "تعذر الاتصال بـ Gemini الآن — اضغط الكرة للمحاولة مجدداً.",
    updatedSummary: "تم تحديث",
    deletedSummary: "تم حذف",
    notesAdded: "ملاحظات محفوظة",
    linksAdded: "روابط محفوظة",
    settingsUpdated: "تم تحديث الإعدادات",
    linksUpdated: "تم تحديث الروابط",
    notesUpdated: "تم تحديث الملاحظات",
    typeInstead: "الكتابة بدلاً من الصوت",
    toggleVoice: "تفعيل/كتم الرد الصوتي",
    askingLabel: "المساعد يسألك — جاوبه بصوتك مباشرة",
    autoListenOn: "الاستماع التلقائي بعد السؤال: مفعّل",
    autoListenOff: "الاستماع التلقائي بعد السؤال: متوقف",
    memorySaved: "تم حفظ تفضيل جديد بالذاكرة",
    memorySection: "ذاكرة وتعلّم المساعد الصوتي",
    memoryDesc: "يحفظ VortexPlan محلياً عاداتك وآخر محادثاتك الصوتية لكي يصبح Gemini أذكى وأسرع ويفهم أسلوبك مع الوقت.",
    memoryEnabled: "تذكّر عاداتي وآخر أوامري الصوتية",
    memoryFactsCount: "عادات متعلّمة",
    memoryHistoryCount: "أوامر صوتية محفوظة",
    memoryEmpty: "لا توجد عادات محفوظة بعد — تحدّث مع المساعد الصوتي وسيتعلم روتينك تدريجياً.",
    memoryClear: "مسح ذاكرة الـ AI",
    memoryPrivacyNote: "تُحفظ محلياً في متصفحك فقط. التسجيلات الصوتية نفسها لا تُخزّن أبداً — فقط ملخصات نصية خفيفة.",
  },
  motivation: {
    todayProgress: "اليوم",
    streak: "الاستمرارية",
    streakDays: "ي",
    completedToday: "أُنجز اليوم",
    scheduledHours: "مخطط",
    lifePulse: "نبض العمر",
    secondsAlive: "ثانية عشتها — اجعل كل دورة ذات قيمة",
    setBirthdateHint: "يمكنك إدخال تاريخ الميلاد في الإعدادات لتفعيل العداد",
  },
  settings: {
    title: "الإعدادات",
    subtitle: "اختر الهوية البصرية، اللغة، مدى الدوامة، والمزامنة",
    languageSection: "اللغة",
    paletteSection: "الهوية البصرية والثيم",
    paletteDesc: "اختر طابع الألوان المفضل لديك — كل ثيم يدعم الوضع الداكن والفاتح بتناسق كامل.",
    paletteNoirDesc: "أوبسيديان دافئ وعنبري ذهبي فاخر",
    paletteNordicDesc: "كحلي محيطي هادئ وفيروزي قطبي",
    paletteSwissDesc: "غرافيت معماري وبرتقالي إشاري حاد",
    appearanceSection: "المظهر",
    darkMode: "داكن",
    lightMode: "فاتح",
    vortexSection: "إعدادات الدوامة",
    defaultViewMode: "وضع عرض الدوامة",
    vortexDaysLabel: "مدى الدوامة (عدد الأيام)",
    vortexDaysDesc: "يحدد عدد اللفات (كل لفة 24 ساعة) من الآن (الحافة الخارجية) نحو المستقبل (المركز).",
    directionNote: "الاتجاه: الحافة الخارجية = الآن ← المركز الداخلي = المستقبل",
    motivationSection: "تحفيز خفيف وخيارات مستقبلية",
    birthdateLabel: "تاريخ الميلاد (اختياري — العمر بالثواني)",
    birthdateDesc: "يعرض عدّاداً هادئاً للتذكير بقيمة الوقت.",
    storageSection: "قاعدة البيانات والمزامنة",
    storageLocal: "الوضع المحلي (المتصفح)",
    storageNeon: "متصل بـ Neon PostgreSQL",
    storageLocalDesc: "يُحفظ عملك تلقائياً في المتصفح. أضف رابط DATABASE_URL من Neon Console في ملف .env.local وشغّل `npm run db:push` لتفعيل الحفظ السحابي المجاني.",
    storageNeonDesc: "متصل مباشرة بقاعدة بيانات Neon PostgreSQL السحابية.",
    dataTools: "النسخ الاحتياطي والبيانات التجريبية",
    confirmClear: "هل تريد حذف جميع الخطط والملاحظات والروابط؟ لا يمكن التراجع عن هذا الإجراء.",
  },
  categories: {
    work: "عمل",
    study: "دراسة",
    health: "صحة ورياضة",
    personal: "شخصي",
    meeting: "اجتماع",
    focus: "تركيز عميق",
    break: "استراحة",
  },
  priorities: {
    low: "منخفضة",
    medium: "متوسطة",
    high: "عالية",
    urgent: "عاجلة",
  },
  statuses: {
    pending: "مجدولة",
    in_progress: "قيد التنفيذ",
    completed: "مكتملة",
  },
  auth: {
    signIn: "تسجيل الدخول",
    signUp: "إنشاء حساب",
    signOut: "تسجيل الخروج",
    guestMode: "وضع الضيف",
    continueAsGuest: "الدخول كضيف",
    openStudio: "دخول الاستوديو",
    profile: "الملف الشخصي",
    adminPanel: "لوحة الأدمن",
    backHome: "الرئيسية",
    nameLabel: "الاسم المعروض",
    namePlaceholder: "اسمك الكريم",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "you@example.com",
    passwordLabel: "كلمة المرور",
    passwordPlaceholder: "6 أحرف على الأقل",
    welcomeBack: "أهلاً بعودتك",
    createYourAccount: "أنشئ حسابك في VortexPlan",
    authSubtitle: "احفظ جدولك، ملاحظاتك، روابطك، وذاكرة المساعد الصوتي وزامنها على كل أجهزتك.",
    switchToSignUp: "مستخدم جديد؟ أنشئ حسابك الآن",
    switchToSignIn: "لديك حساب بالفعل؟ سجّل الدخول",
    bannedError: "تم إيقاف هذا الحساب من قبل الإدارة.",
    invalidCreds: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    emailExists: "يوجد حساب مسجّل بهذا البريد الإلكتروني مسبقاً.",
    guestBadge: "ضيف",
    signedInAs: "مسجّل باسم",
    checkEmailTitle: "تحقّق من بريدك الإلكتروني",
    checkEmailDesc: "أرسلنا رابط تأكيد إلى بريدك الإلكتروني. اضغط على الرابط لتفعيل حسابك وتسجيل الدخول مباشرة.",
    notVerifiedError: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تسجيل الدخول.",
    resendVerification: "إعادة إرسال رابط التحقق",
    verificationResent: "تم إرسال رابط تحقق جديد.",
    devVerifyHint: "وضع التجربة المحلي (قبل تفعيل RESEND_API_KEY):",
    devVerifyBtn: "افتح رابط التحقق الآن",
    verifyingTitle: "جاري تأكيد بريدك الإلكتروني...",
    verifiedSuccessTitle: "تم تأكيد بريدك بنجاح!",
    verifiedSuccessDesc: "حسابك في VortexPlan مفعّل الآن وتم تسجيل دخولك تلقائياً.",
    verifyFailedTitle: "رابط التحقق غير صالح أو منتهي الصلاحية",
    verifyFailedDesc: "اطلب رابط تحقق جديد من صفحة تسجيل الدخول.",
  },
  profile: {
    title: "الملف الشخصي",
    subtitle: "عدّل صورتك الشخصية، اسمك، بريدك الإلكتروني، تاريخ ميلادك، وكلمة المرور.",
    avatarSection: "الصورة الشخصية",
    uploadPhoto: "رفع صورة",
    removePhoto: "إزالة",
    avatarHint: "PNG أو JPG أو WebP — تُقص وتُضغط تلقائياً لمزامنة سريعة.",
    personalSection: "المعلومات الشخصية",
    birthdateLabel: "تاريخ الميلاد (نبض العمر بالثواني)",
    birthdateDesc: "يعرض عدّاداً هادئاً للتذكير بقيمة كل ثانية تعيشها.",
    saveProfile: "حفظ الملف الشخصي",
    profileSaved: "تم حفظ التعديلات بنجاح.",
    emailChangedVerify: "تم تحديث البريد الإلكتروني — اضغط رابط التأكيد المُرسل لبريدك الجديد لتفعيله.",
    verifiedBadge: "موثّق",
    unverifiedBadge: "غير موثّق",
    securitySection: "تغيير كلمة المرور",
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور الجديدة",
    changePassword: "تحديث كلمة المرور",
    passwordChanged: "تم تغيير كلمة المرور بنجاح.",
    passwordMismatch: "كلمتا المرور الجديدتان غير متطابقتين.",
    wrongCurrentPassword: "كلمة المرور الحالية غير صحيحة.",
  },
  byok: {
    sectionTitle: "مفتاح Google Gemini API (المساعد الصوتي)",
    sectionDesc: "اربط مفتاح Google Gemini الخاص بك لتشغيل الأوامر الصوتية، الأسئلة التفاعلية، وتعلّم عاداتك.",
    connectedBadge: "متصل",
    notSetBadge: "غير مفعّل",
    inputPlaceholder: "الصق مفتاح Gemini هنا (AIza...)",
    saveKey: "حفظ المفتاح",
    removeKey: "حذف المفتاح",
    savedNotice: "تم حفظ مفتاح Gemini بأمان.",
    getFreeKey: "الحصول على مفتاح من Google AI Studio",
    overlayTitle: "فعّل المساعد الصوتي بمفتاح Gemini الخاص بك",
    overlayDesc: "أضف مفتاح Google Gemini داخل الإعدادات لتشغيل الأوامر الصوتية والأسئلة التفاعلية والتذكيرات.",
    openSettingsBtn: "إضافة المفتاح من الإعدادات",
    guestNote: "وضع الضيف: يُحفظ المفتاح داخل هذا المتصفح فقط.",
    accountNote: "يُحفظ مشفّراً بـ AES-256-GCM داخل حسابك الخاص فقط.",
    invalidKeyError: "تم رفض مفتاح Gemini — يرجى التأكد منه أو استبداله من الإعدادات.",
  },
  landing: {
    heroBadge: "إدارة وقت مكانية · مساعد صوتي ذكي",
    heroTitle: "شاهد مستقبلك يتدفق",
    heroTitleAccent: "داخل دوامة زمنية حية.",
    heroSubtitle: "استبدل القوائم المرهقة بتجربة زمنية حيّة. وزّع أيامك القادمة على دوامة 2D واقعية، أو حلزون 3D مجسّم، أو برنامج بلوكات كل 30 دقيقة — بإدارة مساعد صوتي ذكي يفهمك.",
    ctaPrimary: "ابدأ مع VortexPlan",
    ctaGuest: "استكشف كضيف",
    featuresNav: "القدرات",
    aboutNav: "عن المطوّر",
    featuresTitle: "مُصمّم للوضوح والتركيز العميق",
    featuresSubtitle: "تنقّل بسلاسة بين العروض — كل خطة، نقطة تذكير، وتداخل زمني يتزامن لحظياً.",
    f1Title: "دوامة 2D وحلزون 3D واقعي",
    f1Desc: "اللحظة الحالية على الحافة الخارجية، والأيام القادمة تنساب نحو المركز بألوان خططك المتوهجة.",
    f2Title: "برنامج البلوكات المستمر",
    f2Desc: "اسحب لتلوين خططك بفترات 30 دقيقة بسلاسة عبر الصباح والمساء وحتى منتصف الليل.",
    f3Title: "مساعد صوتي تفاعلي ذكي",
    f3Desc: "تحدّث بطبيعتك بالعربية أو الإنجليزية أو التركية — يسألك عند الحاجة، يضيف تذكيرات كنقاط على التايم لاين، ويتعلم إيقاعك.",
    f4Title: "مزامنة خاصة وتعدّد مهام ذكي",
    f4Desc: "يكتشف التعارضات تلقائياً ويقسّم المهام المتوازية بوضوح. سجّل لحفظ عالمك على كل أجهزتك أو جرّب كضيف.",
    aboutTag: "عن المهندس المطوّر",
    aboutTitle: "هندسة دقيقة وتصميم هادئ",
    websiteBtn: "moha5o.me",
    contactBtn: "إنستغرام",
    freeForeverNote: "دوامة 2D و 3D · مساعد صوتي Gemini AI · عربي / إنجليزي / تركي · داكن وفاتح",
  },
  admin: {
    title: "لوحة تحكم الأدمن",
    subtitle: "إدارة حسابات المستخدمين، تغيير كلمات المرور، وحالة الحظر.",
    privacyBanner: "ضمان الخصوصية: جداول المستخدمين، ملاحظاتهم، روابطهم، ذاكرة الـ AI ومفاتيحهم خاصة تماماً ولا يمكن عرضها هنا.",
    totalUsers: "إجمالي المستخدمين",
    activeUsers: "نشط",
    bannedUsers: "محظور",
    searchPlaceholder: "ابحث بالاسم أو البريد الإلكتروني...",
    colUser: "المستخدم",
    colRole: "الصلاحية",
    colStatus: "الحالة",
    colJoined: "تاريخ التسجيل",
    colLastLogin: "آخر دخول",
    colActions: "الإجراءات",
    statusActive: "نشط",
    statusBanned: "محظور",
    roleAdmin: "أدمن",
    roleUser: "مستخدم",
    resetPassword: "تغيير كلمة السر",
    banUser: "حظر",
    unbanUser: "فك الحظر",
    deleteUser: "حذف",
    newPasswordLabel: "كلمة المرور الجديدة (6 أحرف على الأقل)",
    banReasonLabel: "سبب الحظر (اختياري)",
    banReasonPlaceholder: "مخالفة الشروط...",
    confirmDeleteUser: "هل تريد حذف هذا الحساب وجميع بياناته نهائياً؟",
    passwordUpdated: "تم تحديث كلمة المرور وإنهاء الجلسات السابقة.",
    noUsersFound: "لا توجد حسابات مطابقة للبحث.",
    never: "أبداً",
  },
};

const tr: TranslationDict = {
  appName: "VortexPlan",
  tagline: "Zaman içe doğru akar — geleceğini girdapta gör",
  nav: {
    vortex: "Girdap",
    todo: "Yapılacaklar",
    calendar: "Takvim",
    timeline: "Zaman Çizelgesi",
    settings: "Ayarlar",
  },
  actions: {
    newPlan: "Yeni Plan",
    quickTodo: "Hızlı Görev",
    save: "Kaydet",
    create: "Plan Oluştur",
    update: "Değişiklikleri Kaydet",
    cancel: "İptal",
    delete: "Sil",
    edit: "Düzenle",
    close: "Kapat",
    scheduleOnVortex: "Girdaba Yerleştir",
    markDone: "Tamamla",
    reopen: "Yeniden Aç",
    resetView: "Görünümü Sıfırla",
    backToNow: "Şimdiye Dön",
    loadDemo: "Örnek Planları Yükle",
    clearAll: "Tüm Verileri Temizle",
    exportJson: "JSON Dışa Aktar",
    importJson: "JSON İçe Aktar",
    addNote: "Not Ekle",
    addLink: "Bağlantı Ekle",
  },
  vortex: {
    mode2d: "2D Girdap",
    mode3d: "3D Girdap",
    modeBlocks: "Bloklar",
    blocksHint: "Yeni plan için 30 dk karelerini sürükle • Düzenlemek için bloğa tıkla",
    now: "ŞİMDİ",
    futureCenter: "Gelecek",
    daysSpan: "Aralık",
    dayUnit: "gün",
    daysUnit: "gün",
    hoursAhead: "saat ileri",
    timeScrub: "Zaman Önizleme",
    liveNow: "Canlı",
    clickToSchedule: "Planlamak için boş hatta tıkla • Yakınlaştırmak için kaydır",
    dragToOrbit: "Döndürmek için sürükle • Yakınlaştırmak için kaydır • Düzenlemek için yaylara tıkla",
    zoomHint: "Yakınlaştır",
    emptyVortex: "Girdabın boş — plan eklemek için + butonuna veya hatta tıkla",
    multitaskBadge: "Paralel",
    dayLabel: "Gün",
    today: "Bugün",
    tomorrow: "Yarın",
    activePlans: "Planlı",
    overlapCount: "Paralel",
    focusNext: "Sıradaki",
    noUpcoming: "Önünde boş zaman var",
  },
  modal: {
    createTitle: "Yeni Plan Oluştur",
    editTitle: "Planı Düzenle",
    titleLabel: "Görev / Plan Başlığı",
    titlePlaceholder: "Derin çalışma, Spor, Toplantı...",
    descriptionLabel: "Notlar ve Detaylar",
    descriptionPlaceholder: "İsteğe bağlı notlar veya detaylar...",
    scheduleToggle: "Girdap Zaman Çizelgesine Yerleştir",
    scheduleHint: "Zaman aralığı, tek noktalı hatırlatıcı pini veya tarihsiz görev seç",
    modeBlock: "Zaman Bloğu",
    modeReminder: "Hatırlatıcı",
    modeUnscheduled: "Yapılacak",
    reminderTime: "Hatırlatıcı Zamanı",
    reminderBadge: "Hatırlatıcı",
    startTime: "Başlangıç Zamanı",
    endTime: "Bitiş Zamanı",
    quickDuration: "Hızlı Süre",
    category: "Kategori",
    priority: "Öncelik",
    color: "Girdap Segment Rengi",
    invalidTimeRange: "Bitiş zamanı başlangıç zamanından sonra olmalıdır.",
    titleRequired: "Lütfen planınız için bir başlık girin.",
  },
  conflict: {
    title: "Zaman Çakışması Tespit Edildi",
    subtitle: "Bu zaman aralığında zaten planlanmış bir görevin var:",
    question: "İkisini aynı anda yapabilir misin, yoksa çakışıyorlar mı?",
    overlapMinutes: "dk çakışma",
    allowMultitask: "Evet, İkisini Birlikte Yap",
    allowMultitaskDesc: "Girdap hattını yan yana paralel renkli şeritlere böler",
    autoShift: "En Yakın Boş Zamana Kaydır",
    autoShiftDesc: "Bu planı otomatik olarak ilk müsait aralığa taşır",
    shiftPreview: "Önerilen aralık",
    multitaskConfirmed: "Çoklu görev onaylandı — iki plan girdapta yan yana görünecek.",
    reviewBeforeSave: "Kaydetmeden önce yukarıdaki çakışma için bir seçenek belirleyin.",
  },
  todo: {
    title: "Yapılacaklar Listesi",
    subtitle: "Fikirleri hızlıca yakala, hazır olduğunda Girdaba yerleştir",
    quickAddPlaceholder: "Hızlı bir görev ekle...",
    add: "Ekle",
    inboxTab: "Planlanmamış",
    scheduledTab: "Planlı",
    completedTab: "Tamamlanan",
    allTab: "Tümü",
    unscheduledCount: "planlanmamış",
    emptyInbox: "Gelen kutusu boş! Yukarıdan görev ekle veya zamanlı plan oluştur.",
    emptyList: "Bu filtreyle eşleşen görev yok.",
    filterPriority: "Öncelik",
    allPriorities: "Tümü",
  },
  calendar: {
    title: "Takvim",
    subtitle: "Her günün ritmine yörüngesel bir bakış",
    today: "Bugün",
    monthView: "Ay",
    weekView: "Hafta",
    noPlansDay: "Açık alan — henüz planlanmış bir görev yok.",
    addOnDay: "Bu Güne Plan Ekle",
    plansCount: "plan",
    selectedDay: "Gün Odağı",
    hoursPlanned: "sa planlı",
    freeDay: "Boş gün",
    weekdaysShort: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"],
  },
  timeline: {
    title: "Zaman Çizelgesi",
    subtitle: "Yaklaşan görevlerinin gün gün kronolojik akışı",
    empty: "Henüz planlanmış görev yok. Akışı görmek için yeni bir plan ekle.",
    minutesShort: "dk",
    hoursShort: "sa",
    multitaskTag: "Paralel",
  },
  notesLinks: {
    panelTitle: "Notlar ve Bağlantılar",
    notesTab: "Notlar",
    linksTab: "Bağlantılar",
    notePlaceholder: "Hızlı bir not yaz...",
    linkTitlePlaceholder: "Yer imi adı",
    linkUrlPlaceholder: "https://...",
    emptyNotes: "Henüz not yok — yukarıdan ekleyebilirsin.",
    emptyLinks: "İlk bağlantını eklemek için + butonuna bas.",
    addBookmark: "Bağlantı Ekle",
  },
  ai: {
    buttonLabel: "Sesli AI",
    title: "Vortex Sesli AI",
    subtitle: "Doğalca konuş — Gemini sesini doğrudan dinleyip Girdabını planlasın.",
    placeholder: "Hızlı bir plan veya hatırlatıcı yaz...",
    send: "Planla",
    thinking: "Sesin analiz ediliyor...",
    listening: "Dinliyorum — doğalca konuş...",
    micStart: "Konuşmak için küreye dokun",
    micStop: "Durdur ve gönder",
    micUnsupported: "Bu tarayıcı mikrofon kaydını desteklemiyor.",
    undoBatch: "Geri Al",
    undone: "Kaldırıldı",
    conflictNotice: "Mevcut planla çakışıyor",
    tryExample: "Örnek dene:",
    example1:
      "Tomorrow at 7:00 AM I have a meeting for 2 hours. After that I must go to the supermarket and buy chicken, vegetables, rice. Remind me at 5:00 PM to open my game, I have an event to attend. Remind me to sleep at 9:00 PM, and remind me after 3 days to check my mail.",
    example2:
      "Yarın sabah 7'de 2 saatlik toplantı. Sonra süpermarkete git. 3 gün sonra mailimi kontrol etmeyi hatırlat.",
    engineLocal: "Dahili Akıllı Motor",
    engineGemini: "Gemini Sesli Bağlı",
    engineOpenai: "LLM Bağlı",
    engineHint: "Tam LLM zekası için .env.local dosyasına GEMINI_API_KEY (Google AI Studio'dan ücretsiz) veya OPENAI_API_KEY ekleyin.",
    addedSummary: "Girdaba Planlandı",
    tapWhenDone: "Bitirince küreye dokun veya Space tuşuna bas",
    tapToSpeakAgain: "Tekrar konuşmak için küreye dokun · Kapatmak için Esc",
    micDenied: "Mikrofon izni reddedildi — tarayıcıdan izin ver veya üstteki klavye simgesini kullan.",
    networkError: "Gemini ile bağlantı kurulamadı — tekrar denemek için küreye dokun.",
    updatedSummary: "Güncellendi",
    deletedSummary: "Silindi",
    notesAdded: "Not kaydedildi",
    linksAdded: "Bağlantı kaydedildi",
    settingsUpdated: "Ayarlar güncellendi",
    linksUpdated: "Bağlantılar güncellendi",
    notesUpdated: "Notlar güncellendi",
    typeInstead: "Yazarak gir",
    toggleVoice: "Sesli yanıtı aç/kapat",
    askingLabel: "Sesli AI soruyor — doğalca yanıtla",
    autoListenOn: "Soru sonrası otomatik dinleme: AÇIK",
    autoListenOff: "Soru sonrası otomatik dinleme: KAPALI",
    memorySaved: "Yeni alışkanlık kaydedildi",
    memorySection: "Sesli AI Hafızası ve Öğrenme",
    memoryDesc: "VortexPlan alışkanlıklarını ve son sesli komutlarını tarayıcında saklar; böylece Gemini zamanla daha hızlı ve akıllı olur.",
    memoryEnabled: "Alışkanlıkları ve son sesli konuşmaları hatırla",
    memoryFactsCount: "öğrenilen alışkanlık",
    memoryHistoryCount: "son sesli kayıt",
    memoryEmpty: "Henüz öğrenilen alışkanlık yok — Sesli AI ile konuştukça rutinlerini öğrenir.",
    memoryClear: "AI Hafızasını Temizle",
    memoryPrivacyNote: "Yalnızca tarayıcında yerel olarak saklanır. Ham ses kayıtları asla kaydedilmez.",
  },
  motivation: {
    todayProgress: "Bugün",
    streak: "Seri",
    streakDays: "g",
    completedToday: "Bugün Biten",
    scheduledHours: "Planlanan",
    lifePulse: "Yaşam Nabzı",
    secondsAlive: "saniyedir hayattasın — her dönüşü değerlendir",
    setBirthdateHint: "Ayarlar'da doğum tarihi ekleyerek canlı sayacı aç",
  },
  settings: {
    title: "Ayarlar",
    subtitle: "Görsel temanı, dilini, girdap aralığını ve senkronizasyonu özelleştir",
    languageSection: "Dil",
    paletteSection: "Görsel Kimlik Teması",
    paletteDesc: "Renk dünyanı seç — her tema hem karanlık hem aydınlık moda uyumludur.",
    paletteNoirDesc: "Sıcak obsidyen ve güneş kehribarı",
    paletteNordicDesc: "Derin okyanus mürekkebi ve arktik turkuaz",
    paletteSwissDesc: "Mimari grafit ve sinyal kırmızısı",
    appearanceSection: "Görünüm",
    darkMode: "Karanlık",
    lightMode: "Aydınlık",
    vortexSection: "Girdap Ayarları",
    defaultViewMode: "Girdap Görünüm Modu",
    vortexDaysLabel: "Girdap Aralığı (Gün)",
    vortexDaysDesc: "ŞİMDİ (dış kenar) noktasından Geleceğe (merkez) kadar kaç adet 24 saatlik tur gösterileceğini belirler.",
    directionNote: "Yön: Dış kenar = ŞİMDİ → İç merkez = Gelecek",
    motivationSection: "Hafif Motivasyon ve Gelecek Özellikler",
    birthdateLabel: "Doğum Tarihi (İsteğe Bağlı — Saniye Cinsinden Yaş)",
    birthdateDesc: "Zamanın değerini hatırlatan sade bir sayaç gösterir.",
    storageSection: "Veritabanı ve Senkronizasyon",
    storageLocal: "Yerel Tarayıcı Modu",
    storageNeon: "Neon PostgreSQL Bağlı",
    storageLocalDesc: "Veriler tarayıcıda anında saklanır. Ücretsiz bulut Postgres senkronizasyonu için Neon Console'dan DATABASE_URL alıp .env.local dosyasına ekleyin ve `npm run db:push` çalıştırın.",
    storageNeonDesc: "Neon Serverless PostgreSQL veritabanına canlı olarak bağlı.",
    dataTools: "Yedekleme ve Örnek Veriler",
    confirmClear: "Tüm planlar, notlar ve bağlantılar silinsin mi? Bu işlem geri alınamaz.",
  },
  categories: {
    work: "İş",
    study: "Ders",
    health: "Sağlık",
    personal: "Kişisel",
    meeting: "Toplantı",
    focus: "Derin Odak",
    break: "Mola",
  },
  priorities: {
    low: "Düşük",
    medium: "Orta",
    high: "Yüksek",
    urgent: "Acil",
  },
  statuses: {
    pending: "Planlı",
    in_progress: "Devam Ediyor",
    completed: "Tamamlandı",
  },
  auth: {
    signIn: "Giriş Yap",
    signUp: "Hesap Oluştur",
    signOut: "Çıkış Yap",
    guestMode: "Misafir Modu",
    continueAsGuest: "Misafir Olarak Devam Et",
    openStudio: "Stüdyoyu Aç",
    profile: "Profil",
    adminPanel: "Yönetici Paneli",
    backHome: "Ana Sayfa",
    nameLabel: "Görünen Ad",
    namePlaceholder: "Adınız",
    emailLabel: "E-posta Adresi",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Şifre",
    passwordPlaceholder: "En az 6 karakter",
    welcomeBack: "Tekrar hoş geldin",
    createYourAccount: "VortexPlan hesabını oluştur",
    authSubtitle: "Girdap takvimini, notlarını, bağlantılarını ve Sesli AI hafızanı tüm cihazlarda senkronize et.",
    switchToSignUp: "Yeni misin? Hesap oluştur",
    switchToSignIn: "Zaten hesabın var mı? Giriş yap",
    bannedError: "Bu hesap yönetici tarafından askıya alındı.",
    invalidCreds: "E-posta veya şifre hatalı.",
    emailExists: "Bu e-posta ile kayıtlı bir hesap zaten var.",
    guestBadge: "Misafir",
    signedInAs: "Giriş yapıldı:",
    checkEmailTitle: "E-postanı kontrol et",
    checkEmailDesc: "Gelen kutuna bir doğrulama bağlantısı gönderdik. Hesabını etkinleştirmek ve giriş yapmak için bağlantıya tıkla.",
    notVerifiedError: "Giriş yapmadan önce lütfen e-posta adresini doğrula.",
    resendVerification: "Doğrulama bağlantısını tekrar gönder",
    verificationResent: "Yeni bir doğrulama bağlantısı gönderildi.",
    devVerifyHint: "Yerel geliştirme önizlemesi (RESEND_API_KEY ayarlı değil):",
    devVerifyBtn: "Doğrulama Bağlantısını Şimdi Aç",
    verifyingTitle: "E-posta doğrulanıyor...",
    verifiedSuccessTitle: "E-posta doğrulandı!",
    verifiedSuccessDesc: "VortexPlan hesabın etkinleştirildi ve oturumun açıldı.",
    verifyFailedTitle: "Doğrulama bağlantısı geçersiz veya süresi dolmuş",
    verifyFailedDesc: "Giriş sayfasından yeni bir doğrulama bağlantısı isteyebilirsin.",
  },
  profile: {
    title: "Profilin",
    subtitle: "Profil fotoğrafını, adını, e-postanı, doğum tarihini ve şifreni yönet.",
    avatarSection: "Profil Fotoğrafı",
    uploadPhoto: "Fotoğraf Yükle",
    removePhoto: "Kaldır",
    avatarHint: "PNG, JPG veya WebP — hızlı senkronizasyon için otomatik optimize edilir.",
    personalSection: "Kişisel Bilgiler",
    birthdateLabel: "Doğum Tarihi (Yaşam Nabzı — Saniye Sayacı)",
    birthdateDesc: "Yaşadığın saniyeleri hatırlatan sakin bir sayaç gösterir.",
    saveProfile: "Profili Kaydet",
    profileSaved: "Profil başarıyla güncellendi.",
    emailChangedVerify: "E-posta güncellendi — doğrulamak için yeni adresine gelen bağlantıya tıkla.",
    verifiedBadge: "Doğrulandı",
    unverifiedBadge: "Doğrulanmadı",
    securitySection: "Şifre Değiştir",
    currentPassword: "Mevcut Şifre",
    newPassword: "Yeni Şifre",
    confirmPassword: "Yeni Şifre (Tekrar)",
    changePassword: "Şifreyi Güncelle",
    passwordChanged: "Şifre başarıyla güncellendi.",
    passwordMismatch: "Yeni şifreler eşleşmiyor.",
    wrongCurrentPassword: "Mevcut şifre hatalı.",
  },
  byok: {
    sectionTitle: "Google Gemini API Anahtarı (Sesli AI)",
    sectionDesc: "Sesli planlama, akıllı takip soruları ve alışkanlık öğrenme için kendi Google Gemini API anahtarını bağla.",
    connectedBadge: "Bağlı",
    notSetBadge: "Ayarlanmadı",
    inputPlaceholder: "Gemini API anahtarını yapıştır (AIza...)",
    saveKey: "Anahtarı Kaydet",
    removeKey: "Anahtarı Kaldır",
    savedNotice: "Gemini API anahtarı güvenle kaydedildi.",
    getFreeKey: "API Anahtarı Al (Google AI Studio)",
    overlayTitle: "Sesli AI'yı Gemini Anahtarınla Etkinleştir",
    overlayDesc: "Sesli planlama, akıllı sorular ve hatırlatıcılar için Ayarlar'a Google Gemini API anahtarını ekle.",
    openSettingsBtn: "Ayarlar'da Anahtar Ekle",
    guestNote: "Misafir modu: yalnızca bu tarayıcıda saklanır.",
    accountNote: "Özel hesabında AES-256-GCM ile şifrelenerek saklanır.",
    invalidKeyError: "Gemini API anahtarın reddedildi — lütfen Ayarlar'dan kontrol et.",
  },
  landing: {
    heroBadge: "Mekânsal Zaman Yönetimi · Ses Öncelikli AI",
    heroTitle: "Geleceğinin Akışını Gör",
    heroTitleAccent: "Yaşayan Bir Girdapta.",
    heroSubtitle: "Düz ve yorucu listeleri geride bırak. Önündeki günleri 2D fırtına girdabı, 3D hacimsel sarmal veya 30 dakikalık blok şeridi üzerinde yönet — etkileşimli Sesli AI ile.",
    ctaPrimary: "VortexPlan'a Başla",
    ctaGuest: "Misafir Olarak Keşfet",
    featuresNav: "Yetenekler",
    aboutNav: "Hakkında",
    featuresTitle: "Mekânsal Netlik İçin Mühendislik",
    featuresSubtitle: "Görünümler arasında anında geçiş yap — her plan, hatırlatıcı ve çakışma eşzamanlı akar.",
    f1Title: "2D Girdap ve 3D Sarmal",
    f1Desc: "ŞİMDİ dış kenarda, gelecek günler merkeze doğru ışıkla sarmallanır.",
    f2Title: "Kesintisiz Blok Programı",
    f2Desc: "AM, PM ve gece yarısı boyunca tek sürüklemeyle 30 dakikalık planlar boya.",
    f3Title: "Etkileşimli Sesli AI",
    f3Desc: "Türkçe, İngilizce veya Arapça doğalca konuş. Eksik detaylarda soru sorar, hatırlatıcı pini ekler ve ritmini öğrenir.",
    f4Title: "Özel Senkron ve Paralel Şeritler",
    f4Desc: "Akıllı çakışma algılama ile çoklu görev şeritleri. Cihazlar arası senkron için giriş yap veya Misafir olarak başla.",
    aboutTag: "Geliştirici Hakkında",
    aboutTitle: "Mühendislik Hassasiyetiyle Tasarlandı",
    websiteBtn: "moha5o.me",
    contactBtn: "Instagram",
    freeForeverNote: "2D & 3D Girdap · Ses Öncelikli Gemini AI · EN / AR / TR · Karanlık & Aydınlık",
  },
  admin: {
    title: "Yönetici Paneli",
    subtitle: "Kullanıcı hesaplarını, şifre sıfırlamalarını ve erişim durumunu yönet.",
    privacyBanner: "Gizlilik Garantisi: Kullanıcı planları, notları, bağlantıları, AI hafızası ve API anahtarları tamamen gizlidir ve burada görüntülenmez.",
    totalUsers: "Toplam Kullanıcı",
    activeUsers: "Aktif",
    bannedUsers: "Yasaklı",
    searchPlaceholder: "İsim veya e-posta ile ara...",
    colUser: "Kullanıcı",
    colRole: "Rol",
    colStatus: "Durum",
    colJoined: "Kayıt Tarihi",
    colLastLogin: "Son Giriş",
    colActions: "İşlemler",
    statusActive: "Aktif",
    statusBanned: "Yasaklı",
    roleAdmin: "Yönetici",
    roleUser: "Kullanıcı",
    resetPassword: "Şifre Değiştir",
    banUser: "Yasakla",
    unbanUser: "Yasağı Kaldır",
    deleteUser: "Sil",
    newPasswordLabel: "Yeni Şifre (en az 6 karakter)",
    banReasonLabel: "Sebep (isteğe bağlı)",
    banReasonPlaceholder: "Kural ihlali...",
    confirmDeleteUser: "Bu hesabı ve tüm verilerini kalıcı olarak silmek istiyor musun?",
    passwordUpdated: "Şifre güncellendi ve eski oturumlar sonlandırıldı.",
    noUsersFound: "Aramana uyan hesap bulunamadı.",
    never: "Hiç",
  },
};

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en,
  ar,
  tr,
};

export function getDirection(lang: Language): "rtl" | "ltr" {
  return lang === "ar" ? "rtl" : "ltr";
}

export function getLocaleCode(lang: Language): string {
  if (lang === "ar") return "ar-SA";
  if (lang === "tr") return "tr-TR";
  return "en-US";
}

