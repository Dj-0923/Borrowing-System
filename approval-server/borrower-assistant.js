"use strict";

const activeLoanStatuses = new Set(["approved", "return_pending"]);

function borrowerAnswerLanguage() {
  return "english";
}

const GREETING_PHRASES = [
  "good (?:morning|afternoon|evening|day|noon)",
  "magandang (?:umaga|tanghali|hapon|gabi|araw)",
  "how are (?:you|u)(?: doing)?",
  "how's it going",
  "what's up",
  "whats up",
  "hello",
  "hiya",
  "howdy",
  "hola",
  "greetings",
  "hey",
  "hi",
  "yo",
  "uy",
  "oy",
  "sup",
  "kumusta",
  "kamusta",
  "musta",
];
const THANKS_PHRASES = [
  "maraming salamat",
  "many thanks",
  "much appreciated",
  "appreciate it",
  "thank you",
  "thank u",
  "thankyou",
  "thanks",
  "thx",
  "tnx",
  "ty",
  "salamat",
  "cheers",
];
const FAREWELL_PHRASES = [
  "good ?bye",
  "bye(?: bye)?",
  "see (?:you|ya)(?: later)?",
  "take care",
  "paalam",
  "ingat",
];
const CONVERSATION_FILLERS = [
  "so much",
  "very much",
  "a lot",
  "sa tulong mo",
  "sa tulong",
  "for the help",
  "for your help",
  "for helping",
  "po",
  "opo",
  "ho",
  "lendy",
  "assistant",
  "bot",
  "there",
  "everyone",
  "all",
  "na",
  "ka",
  "kayo",
  "naman",
  "ba",
  "ngayon",
  "today",
  "much",
  "marami",
  "sobra",
  "talaga",
  "ha",
  "ah",
  "again",
  "din",
  "rin",
  "ok",
  "okay",
  "sige",
  "great",
  "got it",
  "kuya",
  "ate",
  "sir",
  "ma'am",
  "maam",
];
const HELP_REQUEST =
  /^(?:please |pls )?(?:help(?: me)?|tulong|tulungan mo ako|what can you (?:do|help (?:me )?with)|how can you help(?: me)?|how do you work|ano(?: ang)?(?: kaya)?(?: mong gawin|(?: ang)? magagawa mo)|paano mo ako matutulungan)(?: po)?$/;

function normalizeConversationText(question) {
  return String(question || "")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function borrowerAppGuideTopic(question) {
  const normalized = normalizeConversationText(question);
  const asksForGuidance =
    /\b(?:where|find|open|access|navigate|go|tap|click|show me|help|guide|explain|meaning|mean|work|works|use|see|edit|update|change|manage|saan|paano|pano|makikita|pupunta|buksan|gamitin|gumagana|ibig sabihin|baguhin|palitan)\b/.test(
      normalized,
    ) ||
    /\bhow (?:do|can|does|to)\b/.test(normalized) ||
    /\bwhat (?:does|is)\b.{0,30}\b(?:mean|work|tab|screen|page|status)\b/.test(
      normalized,
    ) ||
    /\b(?:tab|screen|page|section)\b/.test(normalized);
  if (!asksForGuidance) return "";

  if (/\b(?:borrowing summary|due soon|total borrowed|current borrowed)\b/.test(normalized)) {
    return "borrowing_summary";
  }
  if (
    /\b(?:notification settings|push notifications?|reminders?|preferences)\b/.test(
      normalized,
    )
  ) {
    return "settings_notifications";
  }
  if (/\b(?:account information|account info|account details)\b/.test(normalized)) {
    return "settings_account";
  }
  if (/\b(?:password|passcode)\b/.test(normalized)) return "settings_password";
  if (/\b(?:log ?out|sign ?out)\b/.test(normalized)) return "settings_logout";
  if (
    /\b(?:about|version)\b/.test(normalized) &&
    /\blendy\b/.test(normalized)
  ) {
    return "settings_about";
  }
  if (/\b(?:settings?|setting page)\b/.test(normalized)) return "settings";

  if (
    /\b(?:return verification|report(?:ed|ing)? return|awaiting approval|pending)\b/.test(
      normalized,
    )
  ) {
    return "loans_pending";
  }
  if (
    /\b(?:how (?:do|can|to|should)|paano|pano)\b.{0,30}\b(?:return|ibalik|ibabalik)\b/.test(
      normalized,
    )
  ) {
    return "loans_borrowed";
  }
  if (/\bcancel\w*\b/.test(normalized) && /\b(?:request|loan|hiram)\b/.test(normalized)) {
    return "loans_pending";
  }
  if (/\b(?:check ?-?out|pick ?-?up|kunin)\b/.test(normalized)) {
    return "loans_approved";
  }
  if (/\bapproved\b/.test(normalized)) return "loans_approved";
  if (/\b(?:borrowed|checked out)\b/.test(normalized)) return "loans_borrowed";
  if (/\b(?:history|returned|cancelled|canceled)\b/.test(normalized)) {
    return "loans_history";
  }
  if (/\bloans?\b/.test(normalized) && /\b(?:status|requests?)\b/.test(normalized)) {
    return "loans";
  }
  if (/\bloans?\b/.test(normalized)) return "loans";
  if (/\bprofile\b/.test(normalized)) return "profile";
  if (/\b(?:home|browse|search bar|filter|category filter)\b/.test(normalized)) {
    return "home";
  }
  if (/\b(?:app|application)\b/.test(normalized)) return "app";
  return "";
}

function stripPhrases(text, phrases) {
  let value = ` ${text} `;
  let changed = true;
  while (changed) {
    changed = false;
    for (const phrase of phrases) {
      const next = value.replace(new RegExp(` (?:${phrase})(?= )`, "g"), "");
      if (next !== value) {
        value = next;
        changed = true;
      }
    }
  }
  return value.trim();
}

function conversationalIntent(question) {
  const text = normalizeConversationText(question);
  if (!text || text.length > 60) return "";
  if (HELP_REQUEST.test(text)) return "help";
  const groups = [
    ["thanks", THANKS_PHRASES],
    ["farewell", FAREWELL_PHRASES],
    ["greeting", GREETING_PHRASES],
  ];
  const matched = groups.filter(
    ([, phrases]) => stripPhrases(text, phrases) !== text,
  );
  if (matched.length === 0) return "";
  const everything = groups.flatMap(([, phrases]) => phrases)
    .concat(CONVERSATION_FILLERS);
  return stripPhrases(text, everything) === "" ? matched[0][0] : "";
}

function manilaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// ---------------------------------------------------------------------------
// Borrowing summary, due-soon, "borrowed today" and other question helpers
// ---------------------------------------------------------------------------

const LOAN_FILTERS = [
  "total",
  "current",
  "returned",
  "due_soon",
  "overdue",
  "pending",
  "borrowed_today",
  "all",
];

const COUNT_WORDS =
  /\b(?:how many|how much|number of|count|total|ilan|ilang|bilang)\b/;
const GUIDANCE_WORDS =
  /\b(?:where|saan|nasaan|paano|pano|how (?:do|can|does|to)|mean|meaning|ibig sabihin|explain|gumagana|works?)\b/;
const LIST_WORDS =
  /\b(?:show|see|view|list|display|which|what|ano|anong|alin|ipakita|tingnan|makita|pakita|silip)\b/;
const ITEM_NOUNS = /\b(?:items?|gamit|kagamitan|equipment)\b/;
const BORROW_WORDS =
  /\b(?:borrow\w*|hiram|hiniram|nahiram|hiramin|humiram|manghiram|checked out)\b/;
const TODAY_WORDS = /\b(?:today|ngayon|ngayong araw)\b/;

function manilaDateOf(value) {
  const millis = typeof value?.toMillis === "function"
    ? value.toMillis()
    : Number(value);
  if (!Number.isFinite(millis) || millis <= 0) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(millis));
}

function daysUntil(end, today) {
  const valid = (value) =>
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (!valid(end) || !valid(today)) return null;
  return Math.round(
    (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      86_400_000,
  );
}

/**
 * Mirrors the Profile screen's "Borrowing summary" rules:
 *  - current  = checked-out or return_pending
 *  - total    = current + returned
 *  - overdue  = current loans past their return date
 */
function isCurrentlyBorrowed(loan) {
  return (
    loan.status === "borrowed" ||
    loan.status === "return_pending" ||
    (loan.status === "approved" && loan.checkedOutAt != null)
  );
}

function loansForFilter(loans, filter, today = manilaToday()) {
  const current = loans.filter(isCurrentlyBorrowed);
  switch (filter) {
    case "total":
      return loans.filter(
        (loan) => isCurrentlyBorrowed(loan) || loan.status === "returned",
      );
    case "current":
      return current;
    case "returned":
      return loans.filter((loan) => loan.status === "returned");
    case "due_soon":
      return current.filter((loan) => {
        const days = daysUntil(loan.end, today);
        return days !== null && days >= 0 && days <= 2;
      });
    case "overdue":
      return current.filter((loan) => isOverdue(loan.end, today));
    case "pending":
      return loans.filter((loan) => loan.status === "pending");
    case "borrowed_today":
      return loans.filter(
        (loan) =>
          (isCurrentlyBorrowed(loan) || loan.status === "returned") &&
          manilaDateOf(loan.checkedOutAt) === today,
      );
    default:
      return [];
  }
}

/**
 * Decides what a "borrowed ... today" style question needs.
 *  "choice" - too vague (e.g. "borrowed items today"): ask the borrower.
 *  "see"    - wants to see what they already borrowed today.
 *  "borrow" - wants to borrow something today.
 */
function borrowedTodayIntent(normalized) {
  if (!TODAY_WORDS.test(normalized) || !BORROW_WORDS.test(normalized)) return "";
  if (/\b(?:where|saan|nasaan|how do|how can|how to|paano|pano)\b/.test(normalized)) {
    return "";
  }
  const wantsToSee =
    (/\b(?:see|show|view|list|display|check|ipakita|tingnan|makita|silip)\b/.test(
      normalized,
    ) &&
      /\b(?:borrowed|checked out|nahiram|hiniram)\b/.test(normalized)) ||
    /\b(?:i borrowed|i have borrowed|have i borrowed|did i borrow|my borrowed|my borrowing|nahiram ko|hiniram ko)\b/.test(
      normalized,
    );
  if (wantsToSee) return "see";
  const wantsToBorrow =
    /\b(?:wanna|want to|wants to|would like to|like to|gusto|nais|balak|can i|may i|could i|pwede|puwede|available)\b/.test(
      normalized,
    );
  if (wantsToBorrow) return "borrow";
  return "choice";
}

/** Classifies the borrower's own summary / count / list questions. */
function myLoanQuery(normalized) {
  if (
    GUIDANCE_WORDS.test(normalized) &&
    !/\bhow (?:many|much)\b/.test(normalized)
  ) {
    return null;
  }
  if (/\bborrowing summary\b|\bmy (?:borrowing )?(?:stats|statistics)\b/.test(normalized)) {
    return { intent: "my_borrowing_summary", loanFilter: "all" };
  }
  const counting = COUNT_WORDS.test(normalized);
  let metric = "";
  if (/\bdue soon\b|\bmalapit nang ibalik\b/.test(normalized)) metric = "due_soon";
  else if (/\boverdue\b|\bpast due\b|\blampas\b|\blagpas\b/.test(normalized)) {
    metric = "overdue";
  } else if (
    /\b(?:returned|naibalik|nabalik|did i return|have i returned)\b/.test(normalized)
  ) {
    metric = "returned";
  } else if (
    /\b(?:currently|current|kasalukuyan|hawak|active)\b/.test(normalized) &&
    (BORROW_WORDS.test(normalized) || ITEM_NOUNS.test(normalized))
  ) {
    metric = "current";
  } else if (/\bpending\b/.test(normalized) && counting) {
    metric = "pending";
  } else if (
    /\b(?:borrowed|nahiram|hiniram|did i borrow|have i borrow)\b/.test(normalized) &&
    !/\b(?:available|in stock|maintenance|repair|inventory)\b/.test(normalized) &&
    !/\b(?:can i|may i|could i|pwede|puwede)\b/.test(normalized)
  ) {
    metric = "total";
  }
  if (!metric) return null;
  if (counting) return { intent: "my_borrowing_summary", loanFilter: metric };
  const listable = ["due_soon", "current", "returned", "overdue"];
  if (!listable.includes(metric)) return null;
  if (metric === "due_soon") {
    return { intent: "my_loan_items", loanFilter: metric };
  }
  if (LIST_WORDS.test(normalized) && (ITEM_NOUNS.test(normalized) || metric === "current")) {
    return { intent: "my_loan_items", loanFilter: metric };
  }
  return null;
}

function inventoryCountKind(normalized) {
  if (/\b(?:maintenance|under repair|being repaired|for repair)\b/.test(normalized)) {
    return "maintenance";
  }
  if (/\b(?:available|in stock|pwede|puwede)\b/.test(normalized)) return "available";
  return "total";
}

function borrowRulesQuestion(normalized) {
  return (
    /\bhow long\b.{0,25}\b(?:can|may|could|should|must)\b.{0,25}\b(?:borrow|keep|use|hiram)\w*\b/.test(
      normalized,
    ) ||
    /\b(?:borrowing|loan|borrow) (?:period|duration|limit|rules?|policy)\b/.test(normalized) ||
    /\bmax(?:imum)?\b.{0,25}\b(?:days?|period|duration|borrow\w*)\b/.test(normalized) ||
    /\bhow many days\b.{0,25}\b(?:borrow|keep|loan)\w*\b/.test(normalized) ||
    /\b(?:gaano katagal|ilang araw)\b.{0,30}\b(?:hiram|humiram|puwede|pwede|maaari)\w*\b/.test(
      normalized,
    )
  );
}

function timeLeftQuestion(normalized) {
  return /\bhow long\b.{0,30}\b(?:until|before|left|remaining|do i have|is due|to return)\b|\b(?:time|days?) left\b|\bhow many days\b.{0,20}\b(?:left|until|before)\b|\b(?:gaano katagal|ilang araw)\b.{0,30}\b(?:na lang|natitira|pa|bago)\b/.test(
    normalized,
  );
}

function categoriesQuestion(normalized) {
  return /\b(?:what|which|ano|anong|alin)\b.{0,25}\b(?:categories|category|kinds?|types?|klase|uri)\b/.test(
    normalized,
  );
}

function itemDetailField(question) {
  const normalized = String(question || "").toLowerCase();
  if (/\b(?:brand|brands|manufacturer|tatak|marka|gawa ng)\b/.test(normalized)) {
    return "brand";
  }
  if (/\bmodel(?: number| name)?\b/.test(normalized)) return "model";
  if (
    /\b(?:condition|kondisyon|kalagayan|gumagana|sira|damaged|maayos)\b/.test(
      normalized,
    )
  ) {
    return "condition";
  }
  if (
    /\b(?:specs?|specifications?|features?|resolution|megapixels?|lumens|battery)\b/.test(
      normalized,
    )
  ) {
    return "specs";
  }
  return "";
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function brandCandidates(equipment) {
  const brands = new Map();
  for (const item of equipment) {
    const brand = typeof item.brand === "string" ? item.brand.trim() : "";
    if (brand) {
      brands.set(brand.toLowerCase(), brand);
    }
  }
  return [...brands.values()];
}

function mentionedBrandOf(normalizedQuestion, equipment) {
  return brandCandidates(equipment)
    .filter((brand) =>
      new RegExp(`\\b${escapeRegExp(brand.toLowerCase())}\\b`).test(
        normalizedQuestion,
      ),
    )
    .sort((a, b) => b.length - a.length)[0] || "";
}

function itemSearchMatch(item, query) {
  const normalizedQuery = String(query || "").trim().toLowerCase();
  if (!normalizedQuery) return true;
  const haystack = [
    item.name,
    item.category,
    item.id,
    item.tag,
    item.brand,
    item.model,
  ]
    .filter((value) => typeof value === "string" || typeof value === "number")
    .join(" ")
    .toLowerCase();
  if (haystack.includes(normalizedQuery)) return true;
  const tokens = normalizedQuery.split(/\s+/).filter((token) => token.length >= 2);
  return (
    tokens.length > 0 &&
    tokens.every(
      (token) =>
        haystack.includes(token) ||
        (token.length > 3 && token.endsWith("s") && haystack.includes(token.slice(0, -1))),
    )
  );
}

function brandItemQuery(question) {
  const ignoredWords = new Set([
    "a", "an", "and", "any", "are", "about", "available", "ba", "brand",
    "brands", "can", "do", "does", "equipment", "for", "gawa", "have",
    "has", "in", "inventory", "is", "it", "item", "items", "kayo", "ko",
    "ma", "marka", "may", "meron", "mo", "mga", "manufacturer", "naman",
    "na", "ng", "ninyo", "namin", "of", "our", "please", "sa", "stock",
    "tatak", "the", "this", "that", "to", "what", "which", "with", "you",
    "your", "yung", "ano", "ang", "anong", "akin", "ako",
  ]);
  return normalizeConversationText(question)
    .split(" ")
    .filter((word) => word && !ignoredWords.has(word))
    .join(" ");
}

function fallbackBorrowerIntent(question, equipment) {
  const conversational = conversationalIntent(question);
  if (conversational) {
    return { intent: conversational, category: "", itemQuery: "" };
  }
  const normalized = question.toLowerCase();
  const plain = normalizeConversationText(question);
  const borrowedToday = borrowedTodayIntent(plain);
  if (borrowedToday === "choice") {
    return { intent: "borrowed_today_choice", category: "", itemQuery: "" };
  }
  if (borrowedToday === "see") {
    return {
      intent: "my_loan_items",
      loanFilter: "borrowed_today",
      category: "",
      itemQuery: "",
    };
  }
  const loanQuery = myLoanQuery(plain);
  if (loanQuery) return { ...loanQuery, category: "", itemQuery: "" };
  const guideTopic = borrowerAppGuideTopic(normalized);
  if (guideTopic) {
    return { intent: "app_guide", guideTopic, category: "", itemQuery: "" };
  }
  const profileField = borrowerProfileField(normalized);
  if (profileField) {
    return { intent: "my_profile", profileField, category: "", itemQuery: "" };
  }
  const mentionedItem = equipment.find((item) =>
    [item.name, item.id, item.tag]
      .filter((value) => typeof value === "string" && value.trim())
      .some((value) => normalized.includes(value.toLowerCase())),
  );
  const mentionedBrand = mentionedBrandOf(normalized, equipment);
  const mentionedCategory = [...new Set(
    equipment
      .map((item) => item.category)
      .filter((category) => typeof category === "string" && category.trim()),
  )].find((category) =>
    normalized.includes(category.toLowerCase()) ||
    normalized.includes(normalizeCategory(category)),
  ) || "";
  const detailField = itemDetailField(normalized);
  const detailQuery = detailField === "brand" ? brandItemQuery(normalized) : "";
  const queryValue =
    mentionedItem?.name ||
    mentionedBrand ||
    (mentionedCategory ? "" : detailQuery);

  if (borrowedToday === "borrow") {
    return {
      intent: "available_items",
      category: mentionedCategory,
      itemQuery: "",
    };
  }
  if (
    COUNT_WORDS.test(plain) &&
    /\b(?:can|may|could) i (?:borrow|request|get)\b|\b(?:pwede|puwede)\b.{0,25}\b(?:hiramin|humiram|manghiram)\b/.test(
      plain,
    )
  ) {
    return {
      intent: "available_items",
      category: mentionedCategory,
      itemQuery: mentionedBrand || "",
    };
  }
  if (borrowRulesQuestion(plain)) {
    return { intent: "borrow_rules", category: "", itemQuery: "" };
  }
  if (categoriesQuestion(plain) && /\b(?:equipment|items?|gamit|kagamitan|inventory|have|meron|mayroon)\b/.test(plain)) {
    return { intent: "inventory_categories", category: "", itemQuery: "" };
  }
  if (
    /\b(?:where|saan|nasaan|location|lokasyon|matatagpuan|makikita|nakalagay|nakalagay)\b/.test(
      plain,
    ) &&
    (mentionedItem || mentionedCategory || mentionedBrand)
  ) {
    return {
      intent: "item_location",
      category: mentionedCategory,
      itemQuery: mentionedItem?.name || mentionedBrand || "",
    };
  }
  if (
    COUNT_WORDS.test(plain) &&
    inventoryCountKind(plain) === "total" &&
    (mentionedCategory ||
      mentionedBrand ||
      /\b(?:items?|equipment|inventory|gamit|kagamitan)\b/.test(plain)) &&
    !/\b(?:my|mine|ko|i|me)\b/.test(plain)
  ) {
    return {
      intent: "inventory_count",
      category: mentionedCategory,
      itemQuery: mentionedBrand || "",
    };
  }
  if (
    timeLeftQuestion(plain) ||
    /\b(deadlines?|due dates?|return dates?|when .* due)\b|\b(?:kailan|kelan)\b.{0,40}\b(?:due|deadline|ibalik\w*|ibabalik|return)\b|\boverdue\b|\bpast due\b|\blampas\b|\blagpas\b|\bhanggang kailan\b|\bwhen\b.{0,20}\b(?:do|should|must|can|will|am) i\b.{0,25}\b(?:return|give back|bring back)\b/.test(
      normalized,
    )
  ) {
    return { intent: "my_loan_deadlines", category: "", itemQuery: "" };
  }
  if (
    /\b(?:my|mine|me|i)\b.{0,35}\b(?:loans?|requests?|borrowed|borrowing|checked out)\b|\bwhat (?:did|have) i borrow\b|\b(?:mga )?(?:loan|request) ko\b|\b(?:ano|anong) (?:mga )?(?:loan|request)s? ko\b|\bhiniram ko\b|\bnahiram ko\b|\bnirequest ko\b|\b(?:loans?|requests?) ko\b|\b(?:loan|borrow|request) history\b|\bmy history\b|\bhistory ko\b|\b(?:active|current|pending|approved|returned) (?:loans?|requests?)\b/.test(
      normalized,
    )
  ) {
    return { intent: "my_loans", category: "", itemQuery: "" };
  }
  const asksAboutMaintenance =
    /\b(?:maintenance|under repair|being repaired|for repair)\b/.test(
      normalized,
    );
  if (asksAboutMaintenance) {
    return mentionedItem
      ? {
          intent: "item_status",
          category: mentionedCategory,
          itemQuery: mentionedItem.name,
        }
      : {
          intent: "maintenance_items",
          category: mentionedCategory,
          itemQuery: "",
        };
  }
  if (
    detailField &&
    (mentionedItem ||
      mentionedCategory ||
      mentionedBrand ||
      detailQuery ||
      /\b(?:equipment|items?|inventory|tools?|devices?|gamit|kagamitan)\b/.test(
        normalized,
      ))
  ) {
    return {
      intent: "item_details",
      category: mentionedCategory,
      itemQuery: queryValue,
    };
  }
  const hasInventoryContext =
    Boolean(mentionedItem || mentionedCategory || mentionedBrand) ||
    /\b(equipment|items?|inventory|stock|borrow|request|recommend|suggest|tools?|devices?|hiram|hiramin|hihiram|humiram|manghiram|manghihiram|paghiram|hiraman|gamit|kagamitan)\b/.test(
      normalized,
    ) ||
    /\b(what|which)\b.{0,30}\bavailable\b|\bwhat can i borrow\b|\b(?:ano|anong|alin)\b.{0,40}\b(?:available|pwedeng hiramin|puwedeng hiramin|hiramin)\b/.test(
      normalized,
    );
  if (!hasInventoryContext) {
    return { intent: "unknown", category: "", itemQuery: "" };
  }
  if (
    /\b(how.*borrow|borrow.*item|how.*request|(?:paano|pano).*(?:hiram|humiram|manghiram|paghiram|borrow|request)|mag-?borrow|mag-?request)\b/.test(
      normalized,
    )
  ) {
    return { intent: "how_to_borrow", category: "", itemQuery: "" };
  }
  if (/\b(status|condition|is .* available)\b/.test(normalized)) {
    return {
      intent: "item_status",
      category: mentionedCategory,
      itemQuery: queryValue,
    };
  }
  if (
    /\b(available|in stock|what can i borrow|may .* available|ano .* available)\b|\b(?:pwede|puwede)\b.{0,25}\bhiramin\b|\b(?:can|may|could) i (?:borrow|request|get)\b|\b(?:do you have|is there|are there)\b|\b(?:meron|mayroon)\s+(?:ba|bang)\b|\bmay\b.{0,30}\bba\b/.test(
      normalized,
    )
  ) {
    return {
      intent: "available_items",
      category: mentionedCategory,
      itemQuery: queryValue,
    };
  }
  if (
    /\b(suggest|recommend|what should i borrow|item for me|i need|looking for|want to borrow|kailangan ko|hanap ko|gusto kong hiramin|gusto ko manghiram|pwede ko bang hiramin|puwede ko bang hiramin|help me (?:find|choose|pick|get)|find me|ipahanap|hanapan mo ako|humanap)\b|\b(?:gusto|nais|balak|plano)\b.{0,20}\b(?:humiram|manghiram|hiramin)\b|\b(?:pwede|puwede)\b.{0,25}\b(?:humiram|manghiram)\b/.test(
      normalized,
    )
  ) {
    return {
      intent: "suggest_item",
      category: mentionedCategory,
      itemQuery: queryValue,
    };
  }
  if (mentionedBrand && !mentionedItem) {
    return {
      intent: "item_details",
      category: mentionedCategory,
      itemQuery: mentionedBrand,
    };
  }
  if (
    mentionedItem ||
    (mentionedCategory &&
      /\b(?:tell me about|describe|explain|details?|information|features?|specs?|specifications?|what (?:is|are)|which|where|saan|nasaan)\b/.test(
        normalized,
      ))
  ) {
    return {
      intent: "item_question",
      category: mentionedCategory,
      itemQuery: queryValue,
    };
  }
  if (
    /\b(?:list|show|catalog|inventory|all items|items list)\b|\b(?:what|which)\s+(?:items?|equipment|tools?|devices?)\b|\b(?:ano|anong|alin|ipakita)\b.{0,40}\b(?:mga )?(?:item|gamit|kagamitan|camera|projector|laptop|tablet)s?\b/.test(
      normalized,
    )
  ) {
    return {
      intent: "inventory_list",
      category: mentionedCategory,
      itemQuery: queryValue,
    };
  }
  return { intent: "unknown", category: "", itemQuery: "" };
}

function borrowerProfileField(question) {
  const normalized = question.toLowerCase();
  if (
    /\bmy\s+(?:first\s+name|fname|given\s+name)\b|\b(?:ano|anong)\s+(?:ang\s+)?(?:first\s+name|fname|given\s+name)\s+ko\b|\b(?:first\s+name|fname|given\s+name)\s+ko\b/.test(
      normalized,
    )
  ) {
    return "firstName";
  }
  if (
    /\bmy\s+middle\s+name\b|\b(?:ano|anong)\s+(?:ang\s+)?(?:middle\s+name|mname)\s+ko\b|\b(?:middle\s+name|mname)\s+ko\b/.test(
      normalized,
    )
  ) {
    return "middleName";
  }
  if (
    /\bmy\s+(?:last\s+name|surname|lname)\b|\b(?:ano|anong)\s+(?:ang\s+)?(?:last\s+name|surname|lname)\s+ko\b|\b(?:last\s+name|surname|lname)\s+ko\b/.test(
      normalized,
    )
  ) {
    return "lastName";
  }
  if (
    /\bmy\s+(?:full\s+)?name\b|\bwhat\s+is\s+my\s+name\b|\b(?:ano|anong)\s+(?:ang\s+)?pangalan\s+ko\b|\bpangalan ko\b/.test(
      normalized,
    )
  ) {
    return "name";
  }
  if (
    /\bmy\s+(?:email|email address)\b|\bwhat email (?:do i use|is on my account)\b|\b(?:ano|anong)\s+(?:ang\s+)?email ko\b|\bemail ko\b/.test(
      normalized,
    )
  ) {
    return "email";
  }
  if (
    /\bmy\s+role\b|\bam i (?:a )?(?:student|faculty)\b|\b(?:ano|anong)\s+(?:ang\s+)?role ko\b|\bstudent ba ako\b|\bfaculty ba ako\b|\brole ko\b/.test(
      normalized,
    )
  ) {
    return "role";
  }
  if (
    /\bmy\s+(?:id|identification|student)\s+number\b|\b(?:ano|anong)\s+(?:ang\s+)?(?:id|student) number ko\b|\bmy\s+(?:student\s+)?id\b|\b(?:student\s+)?(?:id|id number|student number) ko\b/.test(
      normalized,
    )
  ) {
    return "idNumber";
  }
  if (
    /\bmy\s+(?:college|course|program|major)\b|\bwhat (?:course|program|major|college) am i (?:taking|in|studying)\b|\b(?:ano|anong)\s+(?:ang\s+)?(?:college|course|program|major) ko\b|\b(?:college|course|program|major) ko\b/.test(
      normalized,
    )
  ) {
    return "college";
  }
  if (/\bmy\s+year(?:\s+level)?\b|\b(?:ano|anong)\s+(?:ang\s+)?year(?: level)? ko\b|\bwhat year(?: level)? am i\b|\byear(?: level)? ko\b/.test(normalized)) {
    return "yearLevel";
  }
  if (/\bmy\s+(?:block|section)\b|\b(?:ano|anong)\s+(?:ang\s+)?(?:block|section) ko\b|\bwhat (?:block|section) am i\b|\b(?:block|section) ko\b/.test(normalized)) {
    return "block";
  }
  const asksAboutGender =
    /\bmy\s+gender\b|\bwhat(?:'s| is)?\s+gender\s+(?:am i|i am|i'm)\b|\bwhat is my gender\b|\b(?:ano|anong)\s+(?:ang\s+)?(?:gender|kasarian) ko\b/.test(
      normalized,
    );
  const asksAboutOrientation =
    /\b(?:gay|lesbian|bisexual|straight|queer|asexual|pansexual|sexual orientation|sexuality|bakla|tomboy)\b/.test(
      normalized,
    );
  if (asksAboutGender && asksAboutOrientation) {
    return "gender_orientation";
  }
  if (asksAboutGender) {
    return "gender";
  }
  if (
    asksAboutOrientation &&
    /\b(?:am i|i am|i'm|my|ako)\b.{0,30}\b(?:gay|lesbian|bisexual|straight|queer|asexual|pansexual|sexual orientation|sexuality|bakla|tomboy)\b|\b(?:gay|lesbian|bisexual|straight|queer|asexual|pansexual|bakla|tomboy)\b.{0,20}\bako\b/.test(
      normalized,
    )
  ) {
    return "orientation";
  }
  if (
    /\b(?:account|profile)\s+status\b|\bstatus\s+(?:ng|of)\s+(?:my|account ko)\b|\bactive ba (?:ang )?account ko\b|\bis my account active\b|\baccount ko ba ay active\b/.test(
      normalized,
    )
  ) {
    return "accountStatus";
  }
  if (
    /\bhow old am i\b|\bmy age\b|\bdate of birth\b|\bmy birthday\b|\bmy phone(?: number)?\b|\bmy address\b|\bmy height\b|\bedad ko\b|\b(?:ano|anong) (?:ang )?(?:edad|birthday|phone number|address) ko\b|\bilang taon na ako\b/.test(
      normalized,
    )
  ) {
    return "notStored";
  }
  if (
    /\b(?:my|account)\s+password\b|\bpassword ko\b|\b(?:ano|anong)\s+(?:ang\s+)?password ko\b/.test(
      normalized,
    )
  ) {
    return "credentials";
  }
  if (
    /\b(?:my|account)\s+(?:profile )?(?:photo|picture|image|avatar)\b|\b(?:profile )?(?:photo|picture|image|avatar) ko\b|\bdo i have (?:a )?(?:profile )?(?:photo|picture|image|avatar)\b|\blarawan ko\b/.test(
      normalized,
    )
  ) {
    return "profilePhoto";
  }
  if (
    /\bwho am i\b|\bmy profile\b|\bmy account details\b|\bmy (?:personal )?(?:information|info|data|details)\b|\bwhat do you know about me\b|\beverything you know about me\b|\bwhat (?:information|info|data|details) (?:do you have|is saved|do you store) about me\b|\b(?:what|tell me|show me|list) .{0,30}(?:information|info|details|data).{0,30}(?:about me|my account|my profile)\b|\btell me about myself\b|\blist all my (?:account )?(?:details|information|info)\b|\bsino ako\b|\b(?:ano|anong)\b.{0,50}\b(?:info|information|details|data)\b.{0,50}\b(?:ko|akin|account ko|profile ko)\b|\b(?:lahat ng )?(?:info|information|details|data) ng profile ko\b|\bprofile ko\b|\banong alam mo tungkol sa akin\b|\binformation about my account\b/.test(
      normalized,
    )
  ) {
    return "summary";
  }
  return "";
}

function normalizeCategory(category) {
  const normalized = category.trim().toLowerCase();
  return normalized.endsWith("s") ? normalized.slice(0, -1) : normalized;
}

function findInventoryCategory(candidate, equipment) {
  if (typeof candidate !== "string" || !candidate.trim()) return "";
  const normalized = normalizeCategory(candidate);
  return [...new Set(
    equipment
      .map((item) => item.category)
      .filter((category) => typeof category === "string" && category.trim()),
  )].find((category) => normalizeCategory(category) === normalized) || "";
}

function isBorrowerDomainQuestion(question, equipment) {
  return fallbackBorrowerIntent(question, equipment).intent !== "unknown";
}

function categoryMatches(item, category) {
  if (!category) return true;
  return `${item.category || ""} ${item.name || ""}`
    .toLowerCase()
    .includes(category.toLowerCase());
}

function availableItems(equipment, activeLoans, category, itemQuery = "") {
  const borrowedIds = new Set(
    activeLoans
      .filter((loan) => activeLoanStatuses.has(loan.status))
      .map((loan) => loan.equipmentId)
      .filter((id) => typeof id === "string"),
  );
  const normalizedQuery = itemQuery.trim().toLowerCase();
  return equipment
    .filter(
      (item) =>
        !item.maintenance &&
        !borrowedIds.has(item.id) &&
        categoryMatches(item, category) &&
        (!normalizedQuery || itemSearchMatch(item, normalizedQuery)),
    )
    .sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || "")),
    );
}

function itemStatus(item, activeLoans = []) {
  if (item.maintenance === true) return "In Maintenance";
  const loans = activeLoans.filter((loan) => loan.equipmentId === item.id);
  if (loans.some((loan) => loan.status === "return_pending")) {
    return "Return Pending";
  }
  if (loans.some((loan) => loan.status === "approved" && loan.checkedOutAt)) {
    return "Borrowed";
  }
  if (loans.some((loan) => loan.status === "approved")) return "Reserved";
  return "Available";
}

function loanStatusLabel(loan, language = "english") {
  const filipino = language === "filipino";
  if (loan.status === "approved" && loan.checkedOutAt) {
    return filipino ? "Nahiram" : "Borrowed";
  }
  switch (loan.status) {
    case "pending":
      return filipino ? "Pending ng approval" : "Pending approval";
    case "approved":
      return filipino ? "Naaprubahan" : "Approved";
    case "return_pending":
      return filipino ? "Naghihintay ng return verification" : "Return awaiting verification";
    case "returned":
      return filipino ? "Naibalik" : "Returned";
    case "rejected":
      return filipino ? "Tinanggihan" : "Rejected";
    case "cancelled":
      return filipino ? "Kinansela" : "Cancelled";
    default:
      return filipino ? "Hindi alam ang status" : "Unknown status";
  }
}

function matchingItems(equipment, category, itemQuery) {
  const normalizedQuery = (itemQuery || "").trim().toLowerCase();
  return equipment.filter((item) => {
    const categoryMatches = !category ||
      `${item.category || ""} ${item.name || ""}`
        .toLowerCase()
        .includes(category.toLowerCase());
    const queryMatches = !normalizedQuery || itemSearchMatch(item, normalizedQuery);
    return categoryMatches && queryMatches;
  });
}

function isOverdue(end, today) {
  return typeof end === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(end) &&
    typeof today === "string" &&
    end < today;
}

function formatDueDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "no due date saved";
  }
  const date = new Date(`${value}T00:00:00+08:00`);
  if (Number.isNaN(date.getTime())) return "no due date saved";
  return new Intl.DateTimeFormat("en-PH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(date);
}

function buildBorrowerProfileAnswer(
  profileField,
  profile = {},
  language = "english",
) {
  const filipino = language === "filipino";
  if (profileField === "notStored") {
    return filipino
      ? "Walang naka-save na impormasyong iyon sa Lendy profile mo."
      : "That information is not saved in your Lendy profile.";
  }
  if (profileField === "credentials") {
    return filipino
      ? "Hindi ko makikita o maibibigay ang password mo. Para mapalitan ito, gamitin ang Forgot Password o ang password settings sa account mo."
      : "I can't view or provide your password. Use Forgot Password or your account's password settings to change it.";
  }
  if (profileField === "profilePhoto") {
    const hasPhoto = typeof profile.profileImage === "string" &&
      profile.profileImage.startsWith("data:image/");
    return filipino
      ? hasPhoto
        ? "May naka-save na profile photo sa account mo, pero hindi ko ito nasusuri o nailalarawan sa chat."
        : "Walang naka-save na profile photo sa account mo."
      : hasPhoto
        ? "Your account has a saved profile photo, but I can't inspect or describe it in this chat."
        : "There is no profile photo saved on your account.";
  }
  if (profileField === "orientation") {
    return filipino
      ? "Walang naka-save na sexual orientation sa Lendy profile mo, kaya hindi ko masasabi kung gay ka o hindi."
      : "Your Lendy profile does not store sexual orientation, so I can't determine whether you are gay.";
  }
  if (profileField === "gender_orientation") {
    const gender = typeof profile.gender === "string" && profile.gender.trim()
      ? filipino
        ? `Ayon sa Lendy profile mo, ${profile.gender.trim()} ang gender mo. `
        : `Your Lendy profile lists your gender as ${profile.gender.trim()}. `
      : filipino
        ? "Walang nakasave na gender sa Lendy profile mo. "
        : "Your Lendy profile does not list a gender. ";
    return filipino
      ? `${gender}Magkaiba ang gender at sexual orientation. Hindi naka-save sa profile mo ang sexual orientation kaya hindi ko masasabi kung bakla ka o hindi.`
      : `${gender}Gender is different from sexual orientation, and your profile does not store sexual orientation, so I can't determine whether you are gay.`;
  }

  const fields = {
    name: ["name", filipino ? "pangalan" : "name"],
    firstName: ["firstName", "first name"],
    middleName: ["middleName", "middle name"],
    lastName: ["lastName", "last name"],
    email: ["email", filipino ? "email" : "email address"],
    role: ["role", "role"],
    idNumber: ["idNumber", "ID number"],
    college: ["college", filipino ? "course/college" : "college or course"],
    yearLevel: ["yearLevel", "year level"],
    block: ["block", "block"],
    gender: ["gender", "gender"],
    accountStatus: ["status", filipino ? "account status" : "account status"],
  };
  if (profileField === "summary") {
    const labels = filipino
      ? {
          name: "Pangalan",
          firstName: "First name",
          middleName: "Middle name",
          lastName: "Last name",
          email: "Email",
          idNumber: "Student ID",
          role: "Role",
          gender: "Gender",
          college: "College/course",
          yearLevel: "Year level",
          block: "Block",
          status: "Account status",
        }
      : {
          name: "Name",
          firstName: "First name",
          middleName: "Middle name",
          lastName: "Last name",
          email: "Email",
          idNumber: "Student ID",
          role: "Role",
          gender: "Gender",
          college: "College/course",
          yearLevel: "Year level",
          block: "Block",
          status: "Account status",
        };
    const details = [
      typeof profile.name === "string" && profile.name.trim()
        ? `${labels.name}: ${profile.name.trim()}`
        : "",
      typeof profile.firstName === "string" && profile.firstName.trim()
        ? `${labels.firstName}: ${profile.firstName.trim()}`
        : "",
      typeof profile.middleName === "string" && profile.middleName.trim()
        ? `${labels.middleName}: ${profile.middleName.trim()}`
        : "",
      typeof profile.lastName === "string" && profile.lastName.trim()
        ? `${labels.lastName}: ${profile.lastName.trim()}`
        : "",
      typeof profile.email === "string" && profile.email.trim()
        ? `${labels.email}: ${profile.email.trim()}`
        : "",
      typeof profile.idNumber === "string" && profile.idNumber.trim()
        ? `${labels.idNumber}: ${profile.idNumber.trim()}`
        : "",
      typeof profile.role === "string" && profile.role.trim()
        ? `${labels.role}: ${profile.role.trim()}`
        : "",
      typeof profile.gender === "string" && profile.gender.trim()
        ? `${labels.gender}: ${profile.gender.trim()}`
        : "",
      typeof (profile.college || profile.course) === "string" &&
          (profile.college || profile.course).trim()
        ? `${labels.college}: ${(profile.college || profile.course).trim()}`
        : "",
      typeof profile.yearLevel === "string" && profile.yearLevel.trim()
        ? `${labels.yearLevel}: ${profile.yearLevel.trim()}`
        : "",
      typeof profile.block === "string" && profile.block.trim()
        ? `${labels.block}: ${profile.block.trim()}`
        : "",
      typeof profile.status === "string" && profile.status.trim()
        ? `${labels.status}: ${profile.status.trim()}`
        : "",
      typeof profile.profileImage === "string" &&
          profile.profileImage.startsWith("data:image/")
        ? filipino
          ? "Profile photo: May naka-save na larawan"
          : "Profile photo: Saved"
        : "",
    ].filter(Boolean);
    return details.length
      ? filipino
        ? `Ito ang impormasyong naka-save sa Lendy profile mo:\n${details.join("\n")}`
        : `Here is the profile information on your account:\n${details.join("\n")}`
      : filipino
        ? "Wala pang naka-save na impormasyon sa Lendy profile mo."
        : "Your Lendy profile does not have those details saved yet.";
  }

  const field = fields[profileField];
  if (!field) {
    return "I can answer questions about the profile information on your own Lendy account.";
  }
  const [key, label] = field;
  const value = profile[key] || (key === "college" ? profile.course : "");
  if (typeof value !== "string" || !value.trim()) {
    return filipino
      ? `Walang naka-save na ${label} sa Lendy profile mo.`
      : `Your ${label} is not listed in your Lendy profile.`;
  }
  const displayValue = key === "role"
    ? value.charAt(0).toUpperCase() + value.slice(1)
    : value.trim();
  return filipino
    ? `Ang ${label} mo na naka-save sa Lendy profile mo ay ${displayValue}.`
    : `Your ${label} on your Lendy profile is ${displayValue}.`;
}

function buildItemQuestionAnswer({
  category = "",
  itemQuery = "",
  equipment = [],
  activeLoans = [],
  language = "english",
}) {
  const filipino = language === "filipino";
  const matches = matchingItems(equipment, category, itemQuery).slice(0, 5);
  if (matches.length === 0) {
    return itemQuery
      ? filipino
        ? `Walang item na tumutugma sa "${itemQuery}" sa Lendy inventory.`
        : `I couldn't find an item matching "${itemQuery}" in the Lendy inventory.`
      : filipino
        ? "Walang nahanap na tumutugmang item sa Lendy inventory."
        : "I couldn't find a matching item in the Lendy inventory.";
  }
  const details = matches.map((item) => {
    const facts = [
      item.category,
      item.tag ? `Code: ${item.tag}` : "",
      item.location ? `Location: ${item.location}` : "",
      `Status: ${itemStatus(item, activeLoans)}`,
      item.brand,
      item.model,
      item.condition,
      item.description,
      item.specifications || item.specs,
      Array.isArray(item.features) ? item.features.join(", ") : item.features,
    ].filter((value) => typeof value === "string" && value.trim());
    return `${item.name || "Unnamed item"} — ${facts.join("; ")}`;
  });
  return filipino
    ? `Ito ang impormasyong naka-save sa Lendy:\n${details.join("\n")}\nAng makukumpirma ko lang ay ang impormasyong naka-save sa inventory.`
    : `Here is the information recorded in Lendy:\n${details.join("\n")}\nI can only confirm details saved in the inventory.`;
}

function itemDetailValue(item, field) {
  const raw = field === "brand"
    ? item.brand
    : field === "model"
      ? item.model
      : field === "condition"
        ? item.condition
        : field === "specs"
          ? item.specifications || item.specs || item.features
          : item.description;
  const text = Array.isArray(raw)
    ? raw.join(", ")
    : typeof raw === "number"
      ? String(raw)
      : typeof raw === "string"
        ? raw.trim()
        : "";
  return text.slice(0, 160);
}

function buildItemDetailsAnswer({
  question = "",
  category = "",
  itemQuery = "",
  equipment = [],
  activeLoans = [],
  language = "english",
}) {
  const filipino = language === "filipino";
  const matches = matchingItems(equipment, category, itemQuery).slice(0, 8);
  if (matches.length === 0) {
    return itemQuery
      ? filipino
        ? `Walang item na tumutugma sa "${itemQuery}" sa Lendy inventory.`
        : `I couldn't find an item matching "${itemQuery}" in the Lendy inventory.`
      : filipino
        ? "Walang nahanap na tumutugmang item sa Lendy inventory."
        : "I couldn't find a matching item in the Lendy inventory.";
  }
  const requested = itemDetailField(question) || "any";
  if (requested === "brand") {
    const savedBrands = [
      ...new Set(
        matches
          .map((item) => itemDetailValue(item, "brand"))
          .filter(Boolean),
      ),
    ];
    const missingBrand = matches.some(
      (item) => !itemDetailValue(item, "brand"),
    );
    if (savedBrands.length === 0) {
      return filipino ? "Walang naka-lagay na Brand." : "Brand Not specified.";
    }
    const brands = savedBrands.join(", ");
    if (savedBrands.length === 1 && !missingBrand) {
      return filipino
        ? `Ang brand ay ${brands}.`
        : `The brand is ${brands}.`;
    }
    return filipino
      ? `Mga brand na naka-save: ${brands}.${missingBrand ? " May item na walang naka-lagay na Brand." : ""}`
      : `Saved brands: ${brands}.${missingBrand ? " Some items have no brand specified." : ""}`;
  }
  const labels = {
    brand: "Brand",
    model: "Model",
    condition: filipino ? "Kondisyon" : "Condition",
    specs: "Specs",
    description: "Description",
  };
  const fields = requested === "any"
    ? ["brand", "model", "condition", "specs", "description"]
    : [requested];
  const notRecorded = filipino ? "hindi naka-save" : "not recorded";
  const lines = matches.map((item) => {
    const parts = fields
      .map((field) => {
        const value = itemDetailValue(item, field);
        if (value) return `${labels[field]}: ${value}`;
        return field === requested ? `${labels[field]}: ${notRecorded}` : "";
      })
      .filter(Boolean);
    parts.push(`Status: ${itemStatus(item, activeLoans)}`);
    return `${item.name || "Unnamed item"} — ${parts.join("; ")}`;
  });
  return filipino
    ? `Ito ang naka-save sa Lendy para sa ${matches.length} tumutugmang item:\n${lines.join("\n")}\nAng makukumpirma ko lang ay ang impormasyong naka-save sa inventory.`
    : `Here's what Lendy has recorded for ${matches.length} matching item(s):\n${lines.join("\n")}\nI can only confirm details saved in the inventory.`;
}

function buildBorrowerAppGuideAnswer(topic, language) {
  const filipino = language === "filipino";
  const answers = {
    app: [
      "Gamitin ang bottom navigation para pumunta sa Home, Loans, Messages, at Profile. Sa Home ka mag-browse at mag-request ng equipment; sa Loans mo susubaybayan ang request at return. Buksan ang Profile para makita ang account details at pumunta sa Settings gamit ang gear icon.",
      "Use the bottom navigation to open Home, Loans, Messages, and Profile. Browse and request equipment on Home; track requests and returns in Loans. Open Profile to see your account details and go to Settings with the gear icon.",
    ],
    home: [
      "I-tap ang Home sa bottom navigation. Maghanap gamit ang pangalan, room, o asset code, at gamitin ang category at availability filters. I-tap ang item para makita ang detalye; sa available na item, piliin ang Request at ilagay ang borrow at return dates. Nasa Home din ang Fabii assistant button.",
      "Tap Home in the bottom navigation. Search by name, room, or asset code and use the category and availability filters. Tap an item for details; for an available item, choose Request and enter the borrow and return dates. The Fabii assistant button is also on Home.",
    ],
    loans: [
      "I-tap ang Loans sa bottom navigation. Pending ang mga request na naghihintay ng Admin; Approved ang mga aprubado na at puwede nang i-check out gamit ang QR scan; Borrowed ang mga na-check out na at may return date; History ang mga rejected, returned, o cancelled na request. Kapag nag-Report Return ka, lilipat ito sa Pending habang hinihintay ang verification ng Admin.",
      "Tap Loans in the bottom navigation. Pending contains requests waiting for Admin; Approved contains approved requests ready for QR check-out; Borrowed contains checked-out items and their return dates; History contains rejected, returned, or cancelled requests. After you tap Report Return, it moves to Pending while Admin verifies it.",
    ],
    loans_pending: [
      "Sa Loans > Pending makikita ang mga request na naghihintay ng approval ng Admin. Maaari mong i-cancel ang request habang pending pa ito at hindi pa approved. Dito rin mapupunta ang Report Return habang hinihintay ang verification ng Admin; hindi maaaring i-cancel ang return na ipinapa-verify.",
      "Open Loans > Pending to see requests waiting for Admin approval. You can cancel a request while it is still pending and not approved. A reported return also appears here while Admin verifies it; return-verification entries cannot be cancelled.",
    ],
    loans_approved: [
      "Sa Loans > Approved makikita ang mga request na inaprubahan na ng Admin. Para kunin ang item, i-tap ang Check Out at i-scan ang QR code ng item.",
      "Open Loans > Approved to see requests Admin has approved. To check out an item, tap Check Out and scan the item's QR code.",
    ],
    loans_borrowed: [
      "Sa Loans > Borrowed makikita ang mga item na na-check out mo at ang expected return date. Kapag ibabalik mo na, i-tap ang Report Return; lilipat ito sa Pending para sa Admin verification. Kung tinanggihan ang return report, lalabas ulit ito sa Borrowed at maaari mong piliin ang Request Return Again.",
      "Open Loans > Borrowed to see checked-out items and their expected return dates. When returning an item, tap Report Return; it moves to Pending for Admin verification. If the return report is rejected, it appears in Borrowed again with a Request Return Again option.",
    ],
    loans_history: [
      "Sa Loans > History makikita ang mga rejected, returned, at cancelled na request.",
      "Open Loans > History to see rejected, returned, and cancelled requests.",
    ],
    profile: [
      "I-tap ang Profile sa bottom navigation. Makikita rito ang profile photo, pangalan, email, account information, recent borrowings, at borrowing summary. I-tap ang camera icon sa photo para palitan ito. Para sa Settings, i-tap ang gear icon sa kanang itaas.",
      "Tap Profile in the bottom navigation. It shows your profile photo, name, email, account information, recent borrowings, and borrowing summary. Tap the camera icon on your photo to change it. To open Settings, tap the gear icon at the top right.",
    ],
    borrowing_summary: [
      "Nasa Profile > Borrowing summary ang apat na bilang: Total borrowed (mga na-check out na o naibalik), Overdue (mga item na lampas na sa return date o time), Returned (naibalik na), at Current borrowed (mga na-check out o naghihintay ng return verification). Puwede mo rin akong tanungin ng \"ilan ang overdue kong item?\"",
      "Open Profile > Borrowing summary to see four counts: Total borrowed (checked-out or returned items), Overdue (items past their return date or time), Returned, and Current borrowed (items checked out or awaiting return verification). You can also ask me \"how many overdue items do I have?\"",
    ],
    settings: [
      "Mula sa Profile, i-tap ang gear icon sa kanang itaas para buksan ang Settings. Nandoon ang Notification, Account Information, Change Password, About LENDY, at Logout.",
      "From Profile, tap the gear icon at the top right to open Settings. You can find Notification, Account Information, Change Password, About LENDY, and Logout there.",
    ],
    settings_notifications: [
      "Pumunta sa Profile > gear icon > Settings > Notification. Doon mo mapapalitan ang Request approved / rejected alerts, Returns reminders, at Push notification para sa device. Kung naka-off o walang permission ang device notifications, maaaring hindi lumabas ang push alerts.",
      "Go to Profile > gear icon > Settings > Notification. There you can change Request approved / rejected alerts, Returns reminders, and Push notification for the device. Device permissions may also need to allow notifications for push alerts to appear.",
    ],
    settings_account: [
      "Pumunta sa Profile > gear icon > Settings > Account Information. Doon puwedeng i-update ang pangalan, gender, email, at college/course; para sa student accounts, kasama rin ang year level at block. I-save ang changes sa form.",
      "Go to Profile > gear icon > Settings > Account Information. You can update your name, gender, email, and college/course there; student accounts also have year level and block. Save the changes from the form.",
    ],
    settings_password: [
      "Pumunta sa Profile > gear icon > Settings > Change Password. Ilagay ang current password, bagong password na hindi bababa sa 6 na character, at kumpirmahin ito bago mag-update.",
      "Go to Profile > gear icon > Settings > Change Password. Enter your current password, a new password of at least 6 characters, and confirm it before updating.",
    ],
    settings_about: [
      "Pumunta sa Profile > gear icon > Settings > About LENDY para makita ang impormasyon at version ng app.",
      "Go to Profile > gear icon > Settings > About LENDY to see information about the app and its version.",
    ],
    settings_logout: [
      "Pumunta sa Profile > gear icon > Settings > Logout. Hihingi muna ang app ng confirmation bago ka i-log out.",
      "Go to Profile > gear icon > Settings > Logout. The app asks you to confirm before signing you out.",
    ],
  };
  const answer = answers[topic];
  if (!answer) {
    return filipino
      ? "Wala akong gabay para sa bahaging iyan ng app sa ngayon. Matutulungan kita sa Home, Loans, Profile, o Settings."
      : "I don't have a guide for that part of the app yet. I can help with Home, Loans, Profile, or Settings.";
  }
  return answer[filipino ? 0 : 1];
}

function plural(count, singular, pluralForm) {
  return count === 1 ? singular : pluralForm || `${singular}s`;
}

function buildLoanSummaryAnswer({ loanFilter, personalLoans, language, today }) {
  const filipino = language === "filipino";
  const count = (filter) => loansForFilter(personalLoans, filter, today).length;
  if (loanFilter === "all") {
    const lines = filipino
      ? [
          `Total borrowed: ${count("total")}`,
          `Overdue: ${count("overdue")}`,
          `Returned: ${count("returned")}`,
          `Current borrowed: ${count("current")}`,
        ]
      : [
          `Total borrowed: ${count("total")}`,
          `Overdue: ${count("overdue")}`,
          `Returned: ${count("returned")}`,
          `Current borrowed: ${count("current")}`,
        ];
    return `${filipino ? "Ito ang Borrowing summary mo:" : "Here is your borrowing summary:"}\n${lines.join("\n")}`;
  }
  const total = count("total");
  const current = count("current");
  const returned = count("returned");
  const dueSoon = count("due_soon");
  const overdue = count("overdue");
  const pending = count("pending");
  switch (loanFilter) {
    case "due_soon":
      if (dueSoon === 0) {
        return filipino
          ? "Wala kang item na due soon ngayon (due ngayong araw o sa susunod na 2 araw)."
          : "You have no items due soon (due today or within the next 2 days).";
      }
      return filipino
        ? `${dueSoon} item ang due soon mo (due ngayong araw o sa susunod na 2 araw).`
        : `You have ${dueSoon} ${plural(dueSoon, "item")} due soon (due today or within the next 2 days).`;
    case "returned":
      return filipino
        ? `${returned} item na ang naibalik mo.`
        : `You have returned ${returned} ${plural(returned, "item")}.`;
    case "current":
      return filipino
        ? `${current} item ang kasalukuyan mong hawak (current borrowed).`
        : `You currently have ${current} borrowed ${plural(current, "item")}.`;
    case "overdue":
      if (overdue === 0) {
        return filipino
          ? "Wala kang lampas na sa due date."
          : "You have no overdue items.";
      }
      return filipino
        ? `${overdue} item ang lampas na sa due date.`
        : `You have ${overdue} overdue ${plural(overdue, "item")}.`;
    case "pending":
      return filipino
        ? `${pending} request mo ang naghihintay pa ng approval ng Admin.`
        : `You have ${pending} pending ${plural(pending, "request")} waiting for Admin approval.`;
    default:
      return filipino
        ? `Ang total borrowed mo ay ${total} (${current} ang current borrowed at ${returned} ang naibalik na).`
        : `Your total borrowed is ${total}: ${current} currently borrowed and ${returned} returned.`;
  }
}

function buildLoanItemsAnswer({ loanFilter, personalLoans, language, today }) {
  const filipino = language === "filipino";
  const loans = loansForFilter(personalLoans, loanFilter, today);
  if (loanFilter === "borrowed_today") {
    if (loans.length > 0) {
      return filipino
        ? `${loans.length} item ang nahiram mo ngayong araw:`
        : `You borrowed ${loans.length} ${plural(loans.length, "item")} today:`;
    }
    const approvedForToday = personalLoans.filter(
      (loan) =>
        loan.status === "approved" && !loan.checkedOutAt && loan.start === today,
    );
    if (approvedForToday.length > 0) {
      return filipino
        ? `Wala ka pang nakukuhang item ngayong araw, pero may ${approvedForToday.length} approved request kang nakatakda ngayon. I-check out ito sa Loans > Approved gamit ang QR scan.`
        : `You haven't checked out anything today, but you have ${approvedForToday.length} approved ${plural(approvedForToday.length, "request")} scheduled for today. Check ${approvedForToday.length === 1 ? "it" : "them"} out in Loans > Approved with the QR scan.`;
    }
    return filipino
      ? "Wala ka pang nahihiram na item ngayong araw. Gusto mo bang humiram?"
      : "You haven't borrowed any item today. Want to borrow one?";
  }
  const labels = {
    due_soon: ["due soon", "due soon"],
    current: ["currently borrowed", "kasalukuyang hawak"],
    returned: ["returned", "naibalik"],
    overdue: ["overdue", "lampas na sa due date"],
  };
  const [english, tagalog] = labels[loanFilter] || ["matching", "tumutugma"];
  if (loans.length === 0) {
    return filipino
      ? `Walang ${tagalog} na item sa account mo ngayon.`
      : `You have no ${english} items right now.`;
  }
  const shown = Math.min(loans.length, 20);
  const showsDueDate = loanFilter !== "returned";
  return filipino
    ? `Ito ang ${shown} ${tagalog} na item mo${loans.length > shown ? " (unang 20)" : ""}.${showsDueDate ? " Nakasulat sa bawat card ang return date." : ""}`
    : `Here ${shown === 1 ? "is" : "are"} your ${shown} ${english} ${plural(shown, "item")}${loans.length > shown ? " (first 20)" : ""}.${showsDueDate ? " Each card shows its return date." : ""}`;
}

function buildBorrowRulesAnswer(language) {
  return language === "filipino"
    ? "Ang daily request ay puwedeng umabot ng hanggang 14 na araw mula borrow date hanggang return date. Ang hourly request naman ay dapat magsimula at matapos sa iisang petsa, at mas huli ang return time kaysa borrow time. Ibalik ang item sa o bago ang return date na pinili mo, at i-tap ang Report Return sa Loans > Borrowed."
    : "A daily request can run up to 14 days, from the borrow date to the return date. An hourly request must start and end on the same date, with the return time after the borrow time. Return the item on or before the return date you chose, and tap Report Return in Loans > Borrowed.";
}

function buildItemLocationAnswer({ category, itemQuery, equipment, language }) {
  const filipino = language === "filipino";
  const matches = matchingItems(equipment, category, itemQuery).slice(0, 8);
  if (matches.length === 0) {
    return filipino
      ? "Walang item na tumutugma sa tanong mo sa Lendy inventory."
      : "I couldn't find a matching item in the Lendy inventory.";
  }
  if (matches.length === 1) {
    const item = matches[0];
    const name = item.name || "Unnamed item";
    return item.location
      ? filipino
        ? `Ang ${name} ay nasa ${item.location}.`
        : `${name} is located at ${item.location}.`
      : filipino
        ? `Walang naka-save na location para sa ${name}.`
        : `No location is saved for ${name}.`;
  }
  const lines = matches.map(
    (item) =>
      `${item.name || "Unnamed item"} — ${item.location || (filipino ? "walang naka-save na location" : "no location saved")}`,
  );
  return `${filipino ? "Ito ang mga location ng mga tumutugmang item:" : "Here is where the matching items are:"}\n${lines.join("\n")}`;
}

function buildInventoryCountAnswer({
  category,
  itemQuery,
  equipment,
  activeLoans,
  language,
}) {
  const filipino = language === "filipino";
  const matches = matchingItems(equipment, category, itemQuery);
  const available = availableItems(equipment, activeLoans, category, itemQuery).length;
  const subject = category || itemQuery;
  if (matches.length === 0) {
    return filipino
      ? "Walang tumutugmang item sa Lendy inventory."
      : "I couldn't find any matching items in the Lendy inventory.";
  }
  return filipino
    ? `May ${matches.length} item${subject ? ` na "${subject}"` : ""} sa Lendy inventory, at ${available} dito ang available ngayon.`
    : `There ${matches.length === 1 ? "is" : "are"} ${matches.length} ${plural(matches.length, "item")}${subject ? ` matching "${subject}"` : ""} in the Lendy inventory, and ${available} ${available === 1 ? "is" : "are"} available right now.`;
}

function inventoryCategorySummary(equipment, activeLoans) {
  const byCategory = new Map();
  for (const item of equipment) {
    const category = typeof item.category === "string" ? item.category.trim() : "";
    if (!category) continue;
    const entry = byCategory.get(category) || { category, total: 0, available: 0 };
    entry.total += 1;
    if (itemStatus(item, activeLoans) === "Available") entry.available += 1;
    byCategory.set(category, entry);
  }
  return [...byCategory.values()].sort((a, b) => a.category.localeCompare(b.category));
}

function buildInventoryCategoriesAnswer({ equipment, activeLoans, language }) {
  const filipino = language === "filipino";
  const categories = inventoryCategorySummary(equipment, activeLoans);
  if (categories.length === 0) {
    return filipino
      ? "Wala pang category sa Lendy inventory."
      : "There are no equipment categories in Lendy yet.";
  }
  const lines = categories.map((entry) =>
    filipino
      ? `${entry.category} — ${entry.total} item (${entry.available} available)`
      : `${entry.category} — ${entry.total} ${plural(entry.total, "item")} (${entry.available} available)`,
  );
  return `${filipino ? "Ito ang mga kategorya ng equipment sa Lendy:" : "These are the equipment categories in Lendy:"}\n${lines.join("\n")}`;
}

function buildBorrowedTodayChoiceAnswer(language) {
  return language === "filipino"
    ? "Para masagot kita nang tama, ano ang gusto mo?"
    : "To give you the right answer, what would you like to do?";
}

/** Tappable follow-up choices; each choice's question is sent back as typed. */
function buildBorrowerChoices(input) {
  const filipino = input.language === "filipino";
  const today = input.today || manilaToday();
  const loans = input.personalLoans || [];
  const choices = [];
  const add = (english, tagalog) =>
    choices.push({ label: filipino ? tagalog : english, question: filipino ? tagalog : english });
  if (input.intent === "borrowed_today_choice") {
    add("Wanna borrow an item today?", "Gusto mo bang humiram ng item ngayon?");
    add(
      "Wanna see the borrowed item today?",
      "Gusto mo bang makita ang hiniram ko ngayon?",
    );
  } else if (input.intent === "my_borrowing_summary") {
    const has = (filter) => loansForFilter(loans, filter, today).length > 0;
    const wants = (filter) => input.loanFilter === filter || input.loanFilter === "all";
    if (wants("due_soon") && has("due_soon")) {
      add("Show my due soon items", "Ipakita ang mga due soon na item ko");
    }
    if ((wants("current") || input.loanFilter === "total") && has("current")) {
      add("Show my current borrowed items", "Ipakita ang mga current kong hiniram na item");
    }
    if (wants("overdue") && has("overdue")) {
      add("Show my overdue items", "Ipakita ang mga overdue na item ko");
    }
  } else if (
    input.intent === "my_loan_items" &&
    input.loanFilter === "borrowed_today" &&
    loansForFilter(loans, "borrowed_today", today).length === 0
  ) {
    add("Wanna borrow an item today?", "Gusto mo bang humiram ng item ngayon?");
  } else if (input.intent === "inventory_categories") {
    for (const entry of inventoryCategorySummary(
      input.equipment || [],
      input.activeLoans || [],
    ).slice(0, 4)) {
      add(`Available ${entry.category} items?`, `Available na ${entry.category} items?`);
    }
  } else if (input.intent === "inventory_count") {
    add("What items are available?", "Anong mga item ang available?");
  }
  return choices;
}

function loanItemResults(input) {
  const today = input.today || manilaToday();
  const equipment = input.equipment || [];
  const loans = loansForFilter(input.personalLoans || [], input.loanFilter, today);
  const seen = new Set();
  const results = [];
  for (const loan of loans) {
    const key = loan.equipmentId || loan.id || loan.name;
    if (seen.has(key)) continue;
    seen.add(key);
    const item = equipment.find((entry) => entry.id === loan.equipmentId);
    let status;
    if (item) {
      status = itemStatus(item, input.activeLoans || []);
    } else if (loan.status === "return_pending") {
      status = "Return Pending";
    } else if (loan.status === "approved") {
      status = loan.checkedOutAt ? "Borrowed" : "Reserved";
    } else {
      status = "Available";
    }
    results.push({
      id: String(loan.equipmentId || loan.id || key),
      name: (item && item.name) || loan.name || "Unnamed item",
      category: (item && item.category) || "",
      location: (item && item.location) || "",
      tag: (item && item.tag) || "",
      brand: item && typeof item.brand === "string" ? item.brand : "",
      model: item && typeof item.model === "string" ? item.model : "",
      status,
      dueDate:
        loan.status !== "returned" && typeof loan.end === "string" ? loan.end : "",
    });
    if (results.length >= 20) break;
  }
  return results;
}

function buildBorrowerAssistantAnswer({
  intent,
  category = "",
  itemQuery = "",
  equipment = [],
  activeLoans = [],
  personalLoans = [],
  profileField = "",
  personalProfile = {},
  answer = "",
  question = "",
  guideTopic = "",
  loanFilter = "",
  language = "english",
  today = manilaToday(),
}) {
  const filipino = language === "filipino";
  if (intent === "greeting") {
    return filipino
      ? "Kumusta! Ako ang Lendy assistant. Matutulungan kitang tingnan ang available na equipment, ang mga loan at due date mo, at ang profile mo. Ano ang maitutulong ko?"
      : "Hello! I'm the Lendy assistant. I can help you check available equipment, see your loans and due dates, and look up your profile. What would you like to know?";
  }
  if (intent === "thanks") {
    return filipino
      ? "Walang anuman! Sabihan mo lang ako kung may kailangan ka pa tungkol sa equipment o loans mo."
      : "You're welcome! Let me know if you need anything else about Lendy equipment or your loans.";
  }
  if (intent === "farewell") {
    return filipino
      ? "Paalam! Balik ka lang kapag kailangan mo ng tulong sa Lendy."
      : "Goodbye! Come back anytime you need help with Lendy.";
  }
  if (intent === "help") {
    return filipino
      ? "Matutulungan kitang mag-browse ng equipment, tingnan ang sarili mong loans at due dates, at alamin kung paano gamitin ang Home, bawat tab sa Loans, Profile, at Settings. Halimbawa: \"Saan ko makikita ang Pending?\", \"Paano gumagana ang return verification?\" o \"Paano palitan ang notification settings?\""
      : "I can help you browse equipment, check your own loans and due dates, and learn how to use Home, each Loans tab, Profile, and Settings. For example: \"Where do I find Pending?\", \"How does return verification work?\" or \"How do I change notification settings?\"";
  }
  if (intent === "app_guide") {
    return buildBorrowerAppGuideAnswer(guideTopic, language);
  }
  if (intent === "item_details") {
    return buildItemDetailsAnswer({
      question,
      category,
      itemQuery,
      equipment,
      activeLoans,
      language,
    });
  }
  if (intent === "my_profile") {
    return buildBorrowerProfileAnswer(profileField, personalProfile, language);
  }

  if (intent === "how_to_borrow") {
    return filipino
      ? "Pumunta sa Browse, pumili ng available na item, at i-tap ang Request. Piliin ang hiram at return dates, pagkatapos ay isumite ang request. Makikita mo ang approval status sa Loans."
      : "Open Browse, choose an available item, and tap Request. Select your borrow and return dates, then submit the request. You can track its approval in Loans. After approval, check out the item and report its return when you are done.";
  }

  if (intent === "my_borrowing_summary") {
    return buildLoanSummaryAnswer({ loanFilter, personalLoans, language, today });
  }
  if (intent === "my_loan_items") {
    return buildLoanItemsAnswer({ loanFilter, personalLoans, language, today });
  }
  if (intent === "borrowed_today_choice") {
    return buildBorrowedTodayChoiceAnswer(language);
  }
  if (intent === "borrow_rules") return buildBorrowRulesAnswer(language);
  if (intent === "item_location") {
    return buildItemLocationAnswer({ category, itemQuery, equipment, language });
  }
  if (intent === "inventory_count") {
    return buildInventoryCountAnswer({
      category,
      itemQuery,
      equipment,
      activeLoans,
      language,
    });
  }
  if (intent === "inventory_categories") {
    return buildInventoryCategoriesAnswer({ equipment, activeLoans, language });
  }

  if (intent === "my_loan_deadlines") {
    const loans = personalLoans
      .filter(isCurrentlyBorrowed)
      .sort((a, b) => String(a.end || "").localeCompare(String(b.end || "")));
    if (loans.length === 0) {
      return filipino
        ? "Wala kang active loan na may return deadline sa ngayon."
        : "You have no active loans with a return deadline right now.";
    }
    const showTimeLeft = timeLeftQuestion(normalizeConversationText(question));
    const timeLeft = (loan) => {
      const days = daysUntil(loan.end, today);
      if (!showTimeLeft || days === null || days < 0) return "";
      if (days === 0) return filipino ? " — ngayong araw ang due" : " — due today";
      return filipino
        ? ` — ${days} araw na lang`
        : ` — ${days} ${plural(days, "day")} left`;
    };
    return `${filipino ? "Mga return deadline ng active loans mo:" : "Your active loan deadlines:"}\n${loans
      .map(
        (loan) =>
          filipino
            ? `${loan.name || "Unnamed item"} — ibalik sa ${formatDueDate(loan.end)}${isOverdue(loan.end, today) ? " (lampas na)" : ""}${timeLeft(loan)}`
            : `${loan.name || "Unnamed item"} — due ${formatDueDate(loan.end)}${isOverdue(loan.end, today) ? " (overdue)" : ""}${timeLeft(loan)}`,
      )
      .join("\n")}`;
  }

  if (intent === "my_loans") {
    const loans = [...personalLoans]
      .sort((a, b) => String(b.start || "").localeCompare(String(a.start || "")))
      .slice(0, 20);
    if (loans.length === 0) {
      return filipino
        ? "Walang nahanap na loan o request record para sa account mo."
        : "I couldn't find any loan or request records for your account.";
    }
    return `${filipino ? "Mga loan/request record mo sa Lendy:" : "Your Lendy loan/request records:"}\n${loans
      .map((loan) => {
        const dueDate = loan.end
          ? filipino
            ? ` — ibalik sa ${formatDueDate(loan.end)}`
            : ` — return date ${formatDueDate(loan.end)}`
          : "";
        return `${loan.name || "Unnamed item"} — ${loanStatusLabel(loan, language)}${dueDate}`;
      })
      .join("\n")}${personalLoans.length > loans.length
        ? filipino
          ? "\nIpinapakita ang 20 pinakabagong record."
          : "\nShowing the 20 most recent records."
        : ""}`;
  }

  if (intent === "item_question") {
    return answer.trim() || buildItemQuestionAnswer({
      category,
      itemQuery,
      equipment,
      activeLoans,
      language,
    });
  }

  if (intent === "maintenance_items") {
    const matches = equipment.filter(
      (item) =>
        itemStatus(item, activeLoans) === "In Maintenance" &&
        categoryMatches(item, category),
    );
    return filipino
      ? matches.length
        ? `May ${matches.length} item na nasa maintenance sa ngayon.`
        : "Walang item na nasa maintenance sa ngayon."
      : matches.length
        ? `${matches.length} item(s) are currently in maintenance.`
        : "There are no items in maintenance right now.";
  }

  if (intent === "inventory_list" || intent === "item_status") {
    const matches = matchingItems(equipment, category, itemQuery);
    if (matches.length === 0) {
      return itemQuery
        ? filipino
          ? `Walang item na tumutugma sa "${itemQuery}". Tingnan ang pangalan o code at subukan ulit.`
          : `I couldn't find an inventory item matching "${itemQuery}". Check the item name or code and try again.`
        : filipino
          ? "Walang item sa equipment inventory sa ngayon."
          : "There are no items in the equipment inventory right now.";
    }
    if (intent === "item_status" && matches.length === 1) {
      return filipino
        ? `${matches[0].name || "Ang item na ito"} ay kasalukuyang ${itemStatus(matches[0], activeLoans)}.`
        : `${matches[0].name || "This item"} is currently ${itemStatus(matches[0], activeLoans)}.`;
    }
    const shown = Math.min(matches.length, 20);
    return filipino
      ? `Narito ang ${shown} item sa inventory at ang kasalukuyang status ng mga ito.${matches.length > shown ? " Ipinapakita ang unang 20 tugma." : ""}`
      : `Here are ${shown} inventory item(s) and their current status.${matches.length > shown ? " Showing the first 20 matches." : ""}`;
  }

  if (intent === "available_items" || intent === "suggest_item") {
    const matches = availableItems(equipment, activeLoans, category, itemQuery);
    if (intent === "available_items") {
      const description = category
        ? filipino
          ? ` sa kategoryang "${category}"`
          : ` matching "${category}"`
        : itemQuery
          ? filipino
            ? ` na tumutugma sa "${itemQuery}"`
            : ` matching "${itemQuery}"`
          : "";
      if (matches.length === 0) {
        return filipino
          ? `Walang available na item${description} sa ngayon.`
          : `There are no available items${description} right now.`;
      }
      return filipino
        ? `${matches.length} item ang available${description}. Pumili sa ibaba para mag-request.`
        : `${matches.length} item(s) available${description}. Choose one below to request it.`;
    }

    if (matches.length === 0) {
      return category
        ? filipino
          ? `Walang available na item sa "${category}" sa ngayon.`
          : `There are no available items matching "${category}" right now. Try asking what items are available.`
        : filipino
          ? "Walang available na item na maimumungkahi sa ngayon."
          : "There are no available items to suggest right now.";
    }
    return filipino
      ? "Narito ang ilang available na item. I-tap ang Request para pumili ng mga petsa."
      : "Here are some available matches. Tap Request on an item to choose your dates.";
  }

  return filipino
    ? "Makakatulong ako sa mga item at equipment ng Lendy, profile mo, at sarili mong loan/request records. Impormasyong naka-save lang sa Lendy ang makukumpirma ko, kaya hindi ako manghuhula kapag walang detalye."
    : "I can help with Lendy's equipment, your profile, and your own loan/request records. I can only confirm information saved in Lendy, so I won't guess when a detail isn't available.";
}

function buildBorrowerAssistantResponse(input) {
  const answer = buildBorrowerAssistantAnswer(input);
  const availableItemResults =
    input.intent === "available_items" || input.intent === "suggest_item"
      ? availableItems(
          input.equipment,
          input.activeLoans,
          input.category,
          input.itemQuery,
        )
          .slice(0, input.intent === "suggest_item" ? 5 : 20)
      : [];
  if (input.intent === "my_loan_items") {
    return {
      answer,
      items: loanItemResults(input),
      choices: buildBorrowerChoices(input),
    };
  }
  const itemResults =
    input.intent === "item_details"
      ? matchingItems(input.equipment, input.category, input.itemQuery).slice(0, 8)
      : input.intent === "maintenance_items"
      ? matchingItems(input.equipment, input.category, input.itemQuery)
          .filter(
            (item) => itemStatus(item, input.activeLoans) === "In Maintenance",
          )
          .slice(0, 20)
      : input.intent === "item_location"
      ? matchingItems(input.equipment, input.category, input.itemQuery).slice(0, 8)
      : input.intent === "inventory_list" || input.intent === "item_status"
      ? matchingItems(input.equipment, input.category, input.itemQuery)
          .slice(0, 20)
      : input.intent === "item_question" && Array.isArray(input.itemIds)
        ? input.equipment.filter((item) => input.itemIds.includes(item.id))
            .slice(0, 10)
      : input.intent === "item_question"
        ? matchingItems(input.equipment, input.category, input.itemQuery).slice(0, 5)
      : availableItemResults;
  const items = itemResults.map((item) => ({
    id: item.id,
    name: item.name || "Unnamed item",
    category: item.category || "",
    location: item.location || "",
    tag: item.tag || "",
    brand: typeof item.brand === "string" ? item.brand : "",
    model: typeof item.model === "string" ? item.model : "",
    status: itemStatus(item, input.activeLoans),
  }));
  return { answer, items, choices: buildBorrowerChoices(input) };
}

module.exports = {
  buildBorrowerAssistantResponse,
  buildBorrowerChoices,
  borrowerAnswerLanguage,
  loansForFilter,
  LOAN_FILTERS,
  borrowerProfileField,
  findInventoryCategory,
  fallbackBorrowerIntent,
  isBorrowerDomainQuestion,
  itemDetailField,
  itemStatus,
};