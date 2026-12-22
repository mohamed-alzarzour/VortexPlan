import {
  CATEGORY_PRESETS,
  type Language,
  type PlanCategory,
  type PlanPriority,
} from "@/types/vortex";

export interface AiProposedPlan {
  title: string;
  description: string;
  startTime: string | null; // ISO string or null for unscheduled To-Do
  endTime: string | null;
  isReminder?: boolean;
  category: PlanCategory;
  priority: PlanPriority;
  color: string;
  allowOverlap?: boolean;
}

export interface AiProposedNote {
  content: string;
}

export interface AiProposedLink {
  title: string;
  url: string;
}

export interface AiPlanResponse {
  provider: "gemini" | "openai" | "local";
  model: string;
  reply: string;
  plansToCreate: AiProposedPlan[];
  planIdsToDelete: string[];
  notesToCreate: AiProposedNote[];
  linksToCreate: AiProposedLink[];
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  half: 0.5,
  واحد: 1,
  واحدة: 1,
  يومين: 2,
  ساعتين: 2,
  اثنين: 2,
  اثنتين: 2,
  ثلاث: 3,
  ثلاثة: 3,
  اربع: 4,
  أربع: 4,
  اربعة: 4,
  أربعة: 4,
  خمس: 5,
  خمسة: 5,
  ست: 6,
  ستة: 6,
  سبع: 7,
  سبعة: 7,
  bir: 1,
  iki: 2,
  üç: 3,
  dört: 4,
  beş: 5,
  altı: 6,
  yedi: 7,
};

function parseNumToken(token: string): number | null {
  const clean = token.trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(clean)) return parseFloat(clean);
  if (clean in NUMBER_WORDS) return NUMBER_WORDS[clean];
  return null;
}

function inferCategoryAndPriority(text: string): {
  category: PlanCategory;
  priority: PlanPriority;
  color: string;
} {
  const low = text.toLowerCase();
  let category: PlanCategory = "personal";
  let priority: PlanPriority = "medium";

  if (
    /\b(meet|meeting|call|sync|zoom|interview|client|standup)\b|اجتماع|مكالمة|مقابلة|toplantı|görüşme/.test(
      low
    )
  ) {
    category = "meeting";
    priority = "high";
  } else if (
    /\b(mail|email|inbox|work|report|project|office|task|deploy|code|review|deadline)\b|بريد|إيميل|عمل|مشروع|تقرير|iş|mail|proje/.test(
      low
    )
  ) {
    category = "work";
    priority = "medium";
  } else if (
    /\b(study|exam|class|lecture|read|course|homework|university|learn)\b|دراسة|امتحان|محاضرة|قراءة|ders|sınav|çalış/.test(
      low
    )
  ) {
    category = "study";
    priority = "high";
  } else if (
    /\b(gym|workout|run|walk|exercise|doctor|dentist|hospital|medicine|sport)\b|رياضة|نادي|جيم|طبيب|دواء|spor|doktor/.test(
      low
    )
  ) {
    category = "health";
    priority = "medium";
  } else if (
    /\b(sleep|nap|rest|break|lunch|dinner|breakfast|coffee|relax)\b|نوم|أنام|انام|استراحة|غداء|عشاء|فطور|uyku|uyu|mola/.test(
      low
    )
  ) {
    category = "break";
    priority = "low";
  } else if (/\b(focus|deep work|sprint)\b|تركيز|odak/.test(low)) {
    category = "focus";
    priority = "high";
  }

  if (/\b(urgent|asap|critical|important|must)\b|مهم|عاجل|ضروري|acil|önemli/.test(low)) {
    priority = priority === "high" ? "urgent" : "high";
  }

  return {
    category,
    priority,
    color: CATEGORY_PRESETS[category].color,
  };
}

function extractDayOffset(text: string, now: Date): number | null {
  const low = text.toLowerCase();

  // "after 3 days" / "in 3 days" / "بعد 3 أيام" / "3 gün sonra"
  const afterDaysEn = low.match(
    /\b(?:after|in)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+days?\b/
  );
  if (afterDaysEn) {
    const n = parseNumToken(afterDaysEn[1]);
    if (n !== null) return Math.round(n);
  }

  const afterDaysAr = low.match(
    /بعد\s+(يومين|(\d+|ثلاثة?|أربعة?|اربعة?|خمسة?|ستة?|سبعة?)\s*(?:أيام|ايام|يوم))/
  );
  if (afterDaysAr) {
    if (afterDaysAr[1] === "يومين") return 2;
    const numMatch = afterDaysAr[1].match(/\d+|ثلاثة?|أربعة?|اربعة?|خمسة?|ستة?|سبعة?/);
    if (numMatch) {
      const n = parseNumToken(numMatch[0]);
      if (n !== null) return Math.round(n);
    }
  }

  const afterDaysTr = low.match(
    /\b(\d+|bir|iki|üç|dört|beş|altı|yedi)\s+gün\s+sonra\b/
  );
  if (afterDaysTr) {
    const n = parseNumToken(afterDaysTr[1]);
    if (n !== null) return Math.round(n);
  }

  if (/\bday after tomorrow\b|بعد\s*بكرة|بعد\s*غد|öbür\s*gün/.test(low)) return 2;
  if (/\btomorrow\b|بكرة|غدا|غداً|yarın/.test(low)) return 1;
  if (/\btoday\b|اليوم|bugün/.test(low)) return 0;

  // Named weekday (e.g. "on friday", "next monday")
  const weekdays: [RegExp, number][] = [
    [/\bsunday\b|الأحد|الاحد|\bpazar\b/, 0],
    [/\bmonday\b|الإثنين|الاثنين|\bpazartesi\b/, 1],
    [/\btuesday\b|الثلاثاء|\bsalı\b/, 2],
    [/\bwednesday\b|الأربعاء|الاربعاء|\bçarşamba\b/, 3],
    [/\bthursday\b|الخميس|\bperşembe\b/, 4],
    [/\bfriday\b|الجمعة|\bcuma\b/, 5],
    [/\bsaturday\b|السبت|\bcumartesi\b/, 6],
  ];
  for (const [re, targetDay] of weekdays) {
    if (re.test(low)) {
      let diff = (targetDay - now.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      return diff;
    }
  }

  return null;
}

interface ParsedClock {
  hour: number;
  minute: number;
  explicitMeridiem: boolean;
}

function extractClockTime(text: string): ParsedClock | null {
  const low = text.toLowerCase();

  // Match patterns like "at 5:00 p.m.", "7:30 am", "at 9 pm", "الساعة 7 الصبح", "الساعة 5 المسا", "saat 14:30", "17:00"
  const match = low.match(
    /(?:(?:at|@|from|around|الساعة|الساعه|ساعة|saat)\s*)?(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?|in the morning|morning|in the afternoon|afternoon|in the evening|evening|at night|night|صباحا|صباحاً|الصبح|صباح|مساءا|مساءً|مساء|المسا|العصر|بالليل|ليل|sabah|akşam|gece|öğlen)?/
  );

  // Require either a time cue (at/:/am/pm/الساعة/saat/morning/evening) so we don't grab "2 hours" or "3 days"!
  const candidates = [
    ...low.matchAll(
      /(?:(at|@|from|around|by|الساعة|الساعه|ساعة|saat)\s*)?(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?|in the morning|morning|in the afternoon|afternoon|in the evening|evening|at night|night|صباحا|صباحاً|الصبح|صباح|مساءا|مساءً|مساء|المسا|العصر|بالليل|ليل|sabah|akşam|gece|öğlen)?/g
    ),
  ];

  void match;
  for (const m of candidates) {
    const fullEnd = (m.index ?? 0) + m[0].length;
    const afterStr = low.slice(fullEnd, fullEnd + 16);
    // Skip if followed by duration/day unit ("2 hours", "3 days", "30 min")
    if (/^\s*(hours?|hrs?|h\b|mins?|minutes?|days?|weeks?|ساع|دقيق|أيام|ايام|يوم|saat|dakika|gün)/.test(afterStr)) {
      continue;
    }

    const prefix = m[1];
    const hRaw = parseInt(m[2], 10);
    const minRaw = m[3] ? parseInt(m[3], 10) : 0;
    const mer = (m[4] || "").trim();

    if (hRaw > 23 || minRaw > 59) continue;
    // Must have prefix, colon, or meridiem indicator
    if (!prefix && !m[3] && !mer) continue;

    let hour = hRaw;
    let explicitMeridiem = false;

    if (/^p\.?\s*m|afternoon|evening|night|مساء|المسا|العصر|بالليل|ليل|akşam|gece/.test(mer)) {
      explicitMeridiem = true;
      if (hour < 12) hour += 12;
    } else if (/^a\.?\s*m|morning|صباح|الصبح|sabah/.test(mer)) {
      explicitMeridiem = true;
      if (hour === 12) hour = 0;
    } else if (hour >= 13) {
      explicitMeridiem = true;
    } else if (/\bsleep|bed|dinner|tonight|نوم|أنام|انام|عشاء|uyu\b/.test(low) && hour >= 7 && hour <= 11) {
      hour += 12;
      explicitMeridiem = true;
    }

    return { hour, minute: minRaw, explicitMeridiem };
  }

  return null;
}

function extractDurationMinutes(text: string): number | null {
  const low = text.toLowerCase();

  // "for 2 hours", "2.5 hrs", "لمدة ساعتين", "2 saat"
  const hrEn = low.match(
    /(?:for\s+)?(\d+(?:\.\d+)?|half|one|two|three|four|five|six)\s*(?:hours?|hrs?)\b/
  );
  if (hrEn) {
    const n = parseNumToken(hrEn[1]);
    if (n !== null) return Math.max(15, Math.round(n * 60));
  }

  const minEn = low.match(/(?:for\s+)?(\d+)\s*(?:minutes?|mins?)\b/);
  if (minEn) return Math.max(15, parseInt(minEn[1], 10));

  if (/ساعتين/.test(low)) return 120;
  if (/نص(?:ف)?\s*ساعة/.test(low)) return 30;
  if (/ساعة\s*ونص/.test(low)) return 90;
  const hrAr = low.match(/(?:لمدة\s+)?(\d+|ثلاث|أربع|اربع|خمس)\s*ساعات?/);
  if (hrAr) {
    const n = parseNumToken(hrAr[1]);
    if (n !== null) return Math.max(15, Math.round(n * 60));
  }
  if (/لمدة\s+ساعة/.test(low)) return 60;

  const hrTr = low.match(/\b(\d+(?:\.\d+)?|bir|iki|üç|dört)\s*saat(?:lik)?\b/);
  if (hrTr) {
    const n = parseNumToken(hrTr[1]);
    if (n !== null) return Math.max(15, Math.round(n * 60));
  }

  return null;
}

function buildSmartTitleAndDescription(clause: string): {
  title: string;
  description: string;
} {
  let clean = clause.trim();
  let description = "";

  // Extract shopping / item lists like "go to the supermarket and buy chicken, vegetables, rice"
  const buyMatch = clean.match(
    /\b(?:and\s+)?(buy|get|pick up|bring)\s+(.+)$/i
  );
  if (buyMatch && /supermarket|grocery|store|market|shop|mall/i.test(clean)) {
    description = `Buy: ${buyMatch[2].trim().replace(/\.$/, "")}`;
    clean = clean.slice(0, buyMatch.index).trim();
  }

  const buyArMatch = clean.match(/(?:و)?(أشتري|اشتري|شراء|جيب|أجيب)\s+(.+)$/);
  if (buyArMatch && /سوبرماركت|سوق|بقالة|مول/.test(clean)) {
    description = `شراء: ${buyArMatch[2].trim()}`;
    clean = clean.slice(0, buyArMatch.index).trim();
  }

  // Strip conversational filler prefixes & time/date tokens to obtain a clean concise title
  clean = clean
    .replace(
      /^(?:and\s+|then\s+|also\s+|maybe\s+|after that,?\s*|next,?\s*|please\s+|بعدها\s*|وبعدها\s*|و?ذكرني\s*|و?فكرني\s*|sonra\s*|ve\s+)/gi,
      ""
    )
    .replace(
      /^(?:remind me|i have a plan|i have an?|i must|i need to|i want to|i will|i'll|schedule|add|create|plan)\s+/gi,
      ""
    )
    .replace(
      /\b(?:after|in)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+days?\b/gi,
      ""
    )
    .replace(/\b(?:day after tomorrow|tomorrow|today)\b/gi, "")
    .replace(
      /\b(?:at|from|around|by)\s+\d{1,2}(?::\d{2})?\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|in the morning|morning|afternoon|evening|at night|night)?\b/gi,
      ""
    )
    .replace(
      /\b(?:for\s+)?(?:\d+(?:\.\d+)?|one|two|three|four|five|six)\s*(?:hours?|hrs?|minutes?|mins?)\b/gi,
      ""
    )
    .replace(/\s{2,}/g, " ")
    .replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, "")
    .replace(/^(?:to\s+|أن\s+|ان\s+)/i, "")
    .replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, "");

  if (!clean) {
    return { title: "", description };
  }

  // Title-case Latin first letter nicely
  const formattedTitle =
    clean.charAt(0).toUpperCase() + clean.slice(1);

  return { title: formattedTitle, description };
}

function isGenericOrUncertaintyClause(clause: string): {
  isUncertainty: boolean;
  isGenericPlanOnly: boolean;
  isElaborationOnly: boolean;
} {
  const low = clause.trim().toLowerCase();
  const isUncertainty =
    /^(?:it\s+)?(?:may|might|could|or|maybe)\s+(?:be\s+)?/i.test(low) ||
    /^(?:ممكن|يمكن|أو)\s+/.test(low);

  const stripped = buildSmartTitleAndDescription(clause).title.toLowerCase();
  const isGenericPlanOnly =
    !stripped || /^(?:plan|something|task|thing|خطة|شغلة|شيء|planım)$/.test(stripped);

  const isElaborationOnly =
    !extractClockTime(clause) &&
    extractDayOffset(clause, new Date()) === null &&
    !/\b(after that|then|next|and remind|remind me|afterwards|بعدها|وذكرني|sonra)\b/i.test(
      low
    ) &&
    /^(?:i have an? event|there is|it is|because|with|about|لأن|عندي حدث|فيه)/.test(
      low
    );

  return { isUncertainty, isGenericPlanOnly, isElaborationOnly };
}

function makeDateAt(
  baseNow: Date,
  dayOffset: number,
  hour: number,
  minute: number
): Date {
  return new Date(
    baseNow.getFullYear(),
    baseNow.getMonth(),
    baseNow.getDate() + dayOffset,
    hour,
    minute,
    0,
    0
  );
}

/**
 * Built-in Zero-API-Key Intelligent Multi-Language Natural Language Schedule Parser.
 * Parses compound sentences (English, Arabic, Turkish) into structured VortexPlan actions!
 */
export function parseNaturalLanguagePlan(
  prompt: string,
  language: Language,
  now = new Date()
): AiPlanResponse {
  const plansToCreate: AiProposedPlan[] = [];
  const notesToCreate: AiProposedNote[] = [];
  const linksToCreate: AiProposedLink[] = [];

  // Extract any explicit URLs as bookmark links
  const urlMatches = prompt.match(/https?:\/\/[^\s,]+/gi);
  if (urlMatches) {
    for (const url of urlMatches) {
      try {
        const host = new URL(url).hostname.replace(/^www\./, "");
        linksToCreate.push({ title: host, url });
      } catch {
        // ignore invalid URL
      }
    }
  }

  // Normalize dotted meridiems (p.m. / a.m.) BEFORE sentence splitting so they never split mid-time!
  const normalized = prompt
    .replace(/\ba\.\s*m\.?/gi, "am")
    .replace(/\bp\.\s*m\.?/gi, "pm")
    .replace(/\band\s+(?=(?:remind|after that|then|i must|i need|i have|go to|sleep|check))/gi, ". ")
    .replace(/\b(after that|afterwards|then)\b/gi, ". $1")
    .replace(/(وذكرني|وبعدها|بعد هيك|ثم)/g, ". $1")
    .replace(/\b(ve hatırlat|ondan sonra|sonra)\b/gi, ". $1");

  const rawClauses = normalized
    .split(/[.!?\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

  let currentDayOffset = 0;
  let pendingTime: ParsedClock | null = null;
  let pendingNotes: string[] = [];
  let lastCreatedEnd: Date | null = null;

  for (const clause of rawClauses) {
    const low = clause.toLowerCase();
    const dayOff = extractDayOffset(clause, now);
    if (dayOff !== null) {
      currentDayOffset = dayOff;
    }

    const clock = extractClockTime(clause);
    const durationMin = extractDurationMinutes(clause);
    const isChainedAfter = /\b(after that|afterwards|right after|then)\b|بعدها|بعد هيك|ondan sonra|sonra/.test(
      low
    );
    const { isUncertainty, isGenericPlanOnly, isElaborationOnly } =
      isGenericOrUncertaintyClause(clause);

    // Case 1: Uncertainty / refinement clause (e.g. "It may be 7:00 in the morning" / "It may be 2:00")
    if (isUncertainty && clock) {
      if (!pendingTime) {
        pendingTime = clock;
      } else if (
        pendingTime.hour % 12 === clock.hour % 12 &&
        clock.explicitMeridiem
      ) {
        // Clarifies AM/PM for the already-mentioned hour ("at 7:00" -> "7:00 in the morning")
        pendingTime = clock;
      } else {
        // Records alternative time note for the upcoming plan!
        const altH =
          clock.explicitMeridiem || clock.hour >= 7
            ? clock.hour
            : clock.hour + 12;
        const altFormatted = `${String(altH).padStart(2, "0")}:${String(
          clock.minute
        ).padStart(2, "0")}`;
        pendingNotes.push(`Alternative time mentioned: ${altFormatted}`);
      }
      continue;
    }

    // Case 2: Pure setup clause ("I have a plan tomorrow at 7:00") — store context for next clause!
    if (isGenericPlanOnly && (clock || dayOff !== null)) {
      if (clock) pendingTime = clock;
      continue;
    }

    // Case 3: Elaboration on the immediately previous plan ("I have an event to attend")
    if (isElaborationOnly && plansToCreate.length > 0) {
      const prev = plansToCreate[plansToCreate.length - 1];
      const extra = clause.replace(/^i have\s+/i, "").trim();
      prev.description = prev.description
        ? `${prev.description} • ${extra}`
        : extra;
      if (/event/i.test(extra) && !/event/i.test(prev.title)) {
        prev.title = `${prev.title} (Event)`;
      }
      continue;
    }

    // Case 4: Concrete actionable plan or reminder!
    const { title, description } = buildSmartTitleAndDescription(clause);
    if (!title) continue;

    let startDate: Date | null = null;
    const isSleep = /\bsleep\b|نوم|أنام|انام|\buyu\b/i.test(clause);
    const isMailOrQuickReminder = /\b(mail|email|check|call|pill|medicine|remind)\b|بريد|تذكير|hatırlat/i.test(
      clause
    );
    const defaultDuration = durationMin
      ? durationMin
      : isSleep
      ? 60
      : isMailOrQuickReminder && !durationMin
      ? 30
      : 60;

    if (clock) {
      startDate = makeDateAt(now, currentDayOffset, clock.hour, clock.minute);
      pendingTime = null;
    } else if (isChainedAfter && lastCreatedEnd) {
      startDate = new Date(lastCreatedEnd.getTime());
    } else if (pendingTime) {
      startDate = makeDateAt(
        now,
        currentDayOffset,
        pendingTime.hour,
        pendingTime.minute
      );
      pendingTime = null;
    } else if (dayOff !== null) {
      // Scheduled for a future day without specific clock time (e.g. "remind me after 3 days to check my mail") -> 09:00 AM
      startDate = makeDateAt(now, currentDayOffset, 9, 0);
    }

    const endDate: Date | null = startDate
      ? new Date(startDate.getTime() + defaultDuration * 60_000)
      : null;

    const { category, priority, color } = inferCategoryAndPriority(
      `${title} ${description} ${clause}`
    );

    const combinedDesc = [description, ...pendingNotes]
      .filter(Boolean)
      .join(" · ");
    pendingNotes = [];

    plansToCreate.push({
      title,
      description: combinedDesc,
      startTime: startDate ? startDate.toISOString() : null,
      endTime: endDate ? endDate.toISOString() : null,
      category,
      priority,
      color,
    });

    if (endDate) {
      lastCreatedEnd = endDate;
    }
  }

  // Fallback: if user typed a single short task with no dates/times, create a clean To-Do item
  if (
    plansToCreate.length === 0 &&
    notesToCreate.length === 0 &&
    linksToCreate.length === 0 &&
    prompt.trim().length > 0
  ) {
    const { category, priority, color } = inferCategoryAndPriority(prompt);
    plansToCreate.push({
      title: prompt.trim().slice(0, 80),
      description: "",
      startTime: null,
      endTime: null,
      category,
      priority,
      color,
    });
  }

  const count = plansToCreate.length;
  const reply =
    language === "ar"
      ? count > 0
        ? `تم تنظيم وإضافة ${count} ${count === 1 ? "خطة" : "خطط"} على دوامتك مباشرة! يمكنك الضغط على أي بطاقة لتعديل وقتها أو التراجع.`
        : "لم أتمكن من استخراج خطط واضحة من رسالتك. جرّب ذكر الوقت أو اليوم والمهمة."
      : language === "tr"
      ? count > 0
        ? `${count} plan girdabına otomatik olarak eklendi! Herhangi bir karta tıklayıp düzenleyebilir veya geri alabilirsin.`
        : "Mesajından net bir plan çıkaramadım. Gün, saat ve görev belirterek tekrar deneyebilirsin."
      : count > 0
      ? `Done — I organized and placed ${count} ${count === 1 ? "plan" : "plans"} directly onto your Vortex! Click any card to tweak its time, or tap Undo.`
      : "I couldn't extract a clear plan from that. Try mentioning a task with a day or time.";

  return {
    provider: "local",
    model: "vortex-smart-nlp",
    reply,
    plansToCreate,
    planIdsToDelete: [],
    notesToCreate,
    linksToCreate,
  };
}
