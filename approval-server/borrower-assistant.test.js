"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildBorrowerAssistantResponse,
  borrowerAnswerLanguage,
  borrowerProfileField,
  fallbackBorrowerIntent,
  isBorrowerDomainQuestion,
} = require("./borrower-assistant");

const equipment = [
  { id: "eq1", name: "Canon R50", category: "Camera", tag: "CAM-001", location: "Room 1" },
  { id: "eq2", name: "Epson X49", category: "Projector", tag: "PRJ-001", location: "Room 2" },
  { id: "eq3", name: "Dell Latitude", category: "Laptop", tag: "LAP-001", location: "Room 3" },
  { id: "eq4", name: "Camera Two", category: "Camera", tag: "CAM-002", location: "Room 1", maintenance: true },
];
const personalLoans = [
  { id: "l1", name: "Canon R50", equipmentId: "eq1", status: "approved", checkedOutAt: "x", start: "2026-11-01", end: "2026-11-10" },
  { id: "l2", name: "Epson X49", equipmentId: "eq2", status: "approved", start: "2026-11-20", end: "2026-11-30" },
];
const intentOf = (q) => fallbackBorrowerIntent(q, equipment).intent;
const respond = (q, extra = {}) => {
  const classified = fallbackBorrowerIntent(q, equipment);
  return buildBorrowerAssistantResponse({
    ...classified,
    question: q,
    equipment,
    activeLoans: personalLoans,
    personalLoans,
    personalProfile: { name: "Juan" },
    language: borrowerAnswerLanguage(q),
    ...extra,
  });
};

test("greetings are recognized (English, Tagalog, Taglish)", () => {
  for (const q of [
    "hello", "Hi", "hey!", "Hello po", "hi lendy", "good morning", "Good afternoon po",
    "magandang umaga", "magandang hapon po", "kumusta", "kamusta ka na?", "musta po",
    "hello kumusta", "how are you", "hey there", "HELLO!!!", "what's up",
  ]) {
    assert.equal(intentOf(q), "greeting", q);
    assert.ok(isBorrowerDomainQuestion(q, equipment), q);
  }
});

test("a greeting followed by a real question keeps the real intent", () => {
  assert.equal(intentOf("hello, what items are available?"), "available_items");
  assert.equal(intentOf("hi po, ano ang loans ko"), "my_loans");
  assert.equal(intentOf("good morning, what is my email"), "my_profile");
});

test("thanks are recognized (English, Tagalog, Taglish)", () => {
  for (const q of [
    "thanks", "Thank you", "thank you so much!", "thanks a lot", "ty", "thx",
    "salamat", "salamat po", "maraming salamat", "Maraming salamat po!", "ok salamat",
    "sige salamat po", "thank you lendy", "salamat sa tulong",
  ]) {
    assert.equal(intentOf(q), "thanks", q);
  }
});

test("thanks followed by a real question keeps the real intent", () => {
  assert.equal(intentOf("thanks, what are my deadlines?"), "my_loan_deadlines");
});

test("app guidance recognizes Home, each Loans tab, Profile, and Settings", () => {
  const questions = [
    ["Where is the Home screen?", "home"],
    ["Where do I find Pending requests?", "loans_pending"],
    ["What does Approved mean?", "loans_approved"],
    ["How does Borrowed work?", "loans_borrowed"],
    ["Where is the History tab?", "loans_history"],
    ["Where do I find Profile?", "profile"],
    ["Saan ko mahahanap ang Profile?", "profile"],
    ["How do I access Settings?", "settings"],
    ["How do I change notification settings?", "settings_notifications"],
    ["Where do I update account info?", "settings_account"],
    ["How do I change my password?", "settings_password"],
    ["Where can I find About Lendy?", "settings_about"],
    ["How do I log out?", "settings_logout"],
  ];
  for (const [question, guideTopic] of questions) {
    assert.deepEqual(
      fallbackBorrowerIntent(question, equipment),
      { intent: "app_guide", guideTopic, category: "", itemQuery: "" },
      question,
    );
    const reply = respond(question);
    assert.ok(reply.answer.length > 0, question);
    assert.deepEqual(reply.items, [], question);
  }

  const loansGuide = respond("How do the Loans tabs work?").answer;
  for (const tab of ["Pending", "Approved", "Borrowed", "History"]) {
    assert.match(loansGuide, new RegExp(tab));
  }
  const borrowingSummaryGuide = respond(
    "Where can I see the Borrowing summary?",
  ).answer;
  assert.match(borrowingSummaryGuide, /Overdue/);
  assert.doesNotMatch(borrowingSummaryGuide, /Due soon/);
  const notificationGuide = respond(
    "How do I change notification settings?",
  ).answer;
  assert.match(notificationGuide, /Returns reminders/);
  assert.match(notificationGuide, /Push notification/);
});

test("Tagalog app-guidance questions are understood and answered in English", () => {
  const question = "Paano gumagana ang return verification sa Pending?";
  assert.equal(intentOf(question), "app_guide");
  const reply = respond(question);
  assert.match(reply.answer, /Loans > Pending/);
  assert.match(reply.answer, /Admin approval/);
  assert.match(reply.answer, /cannot be cancelled/);
  assert.deepEqual(reply.items, []);
});

test("farewells are recognized", () => {
  for (const q of ["bye", "goodbye", "paalam", "see you", "ingat po", "bye po"]) {
    assert.equal(intentOf(q), "farewell", q);
  }
});

test("help requests are recognized", () => {
  for (const q of ["help", "what can you do", "ano kaya mong gawin", "tulong", "how can you help me"]) {
    assert.equal(intentOf(q), "help", q);
  }
  // Not a bare help request
  assert.equal(intentOf("help me find a projector"), "suggest_item");
});

test("harmless non-Lendy words are not mistaken for greetings/thanks", () => {
  for (const q of ["hi5 is a game", "what is the capital of France", "ok", "na", "ka"]) {
    assert.equal(intentOf(q), "unknown", q);
  }
});

test("answers are always in English regardless of the question language", () => {
  assert.equal(borrowerAnswerLanguage("salamat"), "english");
  assert.equal(borrowerAnswerLanguage("kumusta"), "english");
  assert.equal(borrowerAnswerLanguage("magandang umaga"), "english");
  assert.equal(borrowerAnswerLanguage("hello po"), "english");
  assert.equal(borrowerAnswerLanguage("hello"), "english");
  assert.equal(borrowerAnswerLanguage("thank you"), "english");
  assert.match(respond("salamat po").answer, /^You're welcome/);
  assert.match(respond("kumusta").answer, /^Hello/);
  assert.match(respond("Saan makikita ang projector?").answer, /Room 2/);
  assert.equal(respond("Anong brand ng Canon R50?", {
    equipment: [{ ...equipment[0], brand: "Canon" }],
  }).answer, "The brand is Canon.");
});

test("greeting/thanks/farewell/help replies carry no item data and no invented facts", () => {
  for (const q of ["hello", "salamat po", "bye", "help", "kumusta"]) {
    const { answer, items } = respond(q);
    assert.ok(answer.trim().length > 0, q);
    assert.deepEqual(items, [], q);
    assert.doesNotMatch(answer, /Canon|Epson|Dell|CAM-001/, q);
  }
  assert.match(respond("hello").answer, /Lendy/);
  assert.match(respond("hello").answer, /^Hello/);
  assert.match(respond("salamat po").answer, /You're welcome/);
  assert.match(respond("thank you").answer, /welcome/i);
  assert.match(respond("kumusta").answer, /^Hello/);
});

test("Filipino borrow verbs (humiram/manghiram/paghiram) are understood", () => {
  assert.equal(intentOf("gusto ko manghiram"), "suggest_item");
  assert.equal(intentOf("gusto kong humiram ng camera"), "suggest_item");
  assert.equal(intentOf("pwede ba akong humiram ng laptop?"), "suggest_item");
  assert.equal(intentOf("paano humiram ng gamit"), "how_to_borrow");
  assert.equal(intentOf("paano manghiram"), "how_to_borrow");
  assert.equal(intentOf("pano mag-request"), "how_to_borrow");
});

test("availability phrased as 'do you have', 'is there', 'can I borrow', 'meron ba'", () => {
  let r = fallbackBorrowerIntent("do you have a projector?", equipment);
  assert.equal(r.intent, "available_items");
  assert.equal(r.category, "Projector");
  r = fallbackBorrowerIntent("can I borrow a camera", equipment);
  assert.equal(r.intent, "available_items");
  assert.equal(r.category, "Camera");
  r = fallbackBorrowerIntent("meron bang laptop?", equipment);
  assert.equal(r.intent, "available_items");
  assert.equal(r.category, "Laptop");
  r = fallbackBorrowerIntent("may projector ba kayo", equipment);
  assert.equal(r.intent, "available_items");
  assert.equal(intentOf("is there any camera I can borrow"), "available_items");
});

test("availability answers stay grounded in inventory", () => {
  const { answer, items } = respond("can I borrow a camera");
  // Canon R50 is checked out and Camera Two is in maintenance, so no camera is available.
  assert.equal(items.length, 0);
  assert.match(answer, /no available items/i);
  const laptops = respond("meron bang laptop?");
  assert.deepEqual(laptops.items.map((i) => i.id), ["eq3"]);
});

test("brand answers use only saved brands and include matching item cards", () => {
  const savedBrand = respond("What brand is Canon R50?", {
    equipment: [{ ...equipment[0], brand: "Canon" }],
  });
  assert.equal(savedBrand.answer, "The brand is Canon.");
  assert.deepEqual(savedBrand.items.map((item) => item.id), ["eq1"]);

  const savedFilipinoBrand = respond("Anong brand ng Canon R50?", {
    equipment: [{ ...equipment[0], brand: "Canon" }],
  });
  assert.equal(savedFilipinoBrand.answer, "The brand is Canon.");
  assert.deepEqual(savedFilipinoBrand.items.map((item) => item.id), ["eq1"]);

  const missingEnglishBrand = respond("What brand is Camera Two?", {
    equipment: [equipment[3]],
  });
  assert.equal(missingEnglishBrand.answer, "Brand Not specified.");
  assert.deepEqual(missingEnglishBrand.items.map((item) => item.id), ["eq4"]);

  for (const question of [
    "Anong brand ng camera?",
    "Anong brand ng Camera meron kayo?",
    "Ano ang brand ng Camera?",
  ]) {
    const missingFilipinoBrand = respond(question, {
      equipment: [equipment[3]],
    });
    assert.equal(missingFilipinoBrand.answer, "Brand Not specified.");
    assert.deepEqual(
      missingFilipinoBrand.items.map((item) => item.id),
      ["eq4"],
    );
  }
});

test("brand questions match arbitrary item-name keywords, not only cameras", () => {
  const keyboard = {
    id: "keyboard-1",
    name: "Mechanical Keyboard",
    category: "Accessories",
    tag: "KEY-001",
    location: "IT Room",
  };
  const question = "Ano ang brand ng Keyboard?";
  const classified = fallbackBorrowerIntent(question, [keyboard]);
  assert.deepEqual(classified, {
    intent: "item_details",
    category: "",
    itemQuery: "keyboard",
  });
  const missingBrand = buildBorrowerAssistantResponse({
    ...classified,
    question,
    equipment: [keyboard],
    language: borrowerAnswerLanguage(question),
  });
  assert.equal(missingBrand.answer, "Brand Not specified.");
  assert.deepEqual(missingBrand.items.map((item) => item.id), ["keyboard-1"]);

  const savedKeyboard = { ...keyboard, brand: "Logitech" };
  const savedBrand = buildBorrowerAssistantResponse({
    ...classified,
    question,
    equipment: [savedKeyboard],
    language: borrowerAnswerLanguage(question),
  });
  assert.equal(savedBrand.answer, "The brand is Logitech.");
  assert.deepEqual(savedBrand.items.map((item) => item.id), ["keyboard-1"]);
});

test("deadline questions phrased 'when do I return', overdue, hanggang kailan", () => {
  for (const q of [
    "when do I return the camera",
    "when should i return my loan",
    "do I have any overdue items?",
    "is my loan past due",
    "lampas na ba sa due date ang hiniram ko",
    "hanggang kailan ko pwedeng hawakan ang camera",
  ]) {
    assert.equal(intentOf(q), "my_loan_deadlines", q);
  }
  // Not about the user's own loan
  assert.notEqual(intentOf("when will the projector be returned"), "my_loan_deadlines");
});

test("overdue loans are flagged using stored dates only", () => {
  const { answer } = respond("do I have overdue items?", { today: "2026-11-22" });
  assert.match(answer, /Canon R50 — due [^\n]*2026 \(overdue\)/);
  assert.doesNotMatch(answer, /Epson X49[^\n]*overdue/);
  const tagalogQuestion = respond("lampas na ba sa due date ang hiniram ko", { today: "2026-11-22" }).answer;
  assert.match(tagalogQuestion, /Canon R50 — due [^\n]*2026 \(overdue\)/);
});

test("plural deadline wording is understood", () => {
  assert.equal(intentOf("what are my deadlines"), "my_loan_deadlines");
  assert.equal(intentOf("ano ang return dates ko"), "my_loan_deadlines");
});

test("loan history phrasing", () => {
  for (const q of ["loan history", "show my history", "ano ang nahiram ko", "mga nirequest ko", "active requests ko"]) {
    assert.equal(intentOf(q), "my_loans", q);
  }
  assert.equal(intentOf("what are my pending loans"), "my_loans");
});

test("profile field phrasing without 'ano ang' / 'my'", () => {
  assert.equal(borrowerProfileField("what is my student id"), "idNumber");
  assert.equal(borrowerProfileField("student id ko"), "idNumber");
  assert.equal(borrowerProfileField("what year level am i"), "yearLevel");
  assert.equal(borrowerProfileField("what block am i in"), "block");
  assert.equal(borrowerProfileField("email ko po"), "email");
  assert.equal(borrowerProfileField("role ko"), "role");
  assert.equal(borrowerProfileField("course ko"), "college");
  assert.equal(borrowerProfileField("year ko"), "yearLevel");
  assert.equal(borrowerProfileField("block ko"), "block");
  assert.equal(borrowerProfileField("pangalan ko"), "name");
});

test("first, middle, and last name questions use their saved profile fields", () => {
  const personalProfile = {
    name: "Juan Santos Dela Cruz",
    firstName: "Juan",
    middleName: "Santos",
    lastName: "Dela Cruz",
  };
  const cases = [
    ["ano ang Fname ko?", "firstName", "first name", "Juan"],
    ["what is my first name?", "firstName", "first name", "Juan"],
    ["ano ang Mname ko?", "middleName", "middle name", "Santos"],
    ["ano ang Lname ko?", "lastName", "last name", "Dela Cruz"],
  ];

  for (const [question, field, label, value] of cases) {
    const classified = fallbackBorrowerIntent(question, equipment);
    assert.equal(classified.intent, "my_profile", question);
    assert.equal(classified.profileField, field, question);
    const { answer } = buildBorrowerAssistantResponse({
      ...classified,
      question,
      personalProfile,
      language: "filipino",
    });
    assert.equal(
      answer,
      `Ang ${label} mo na naka-save sa Lendy profile mo ay ${value}.`,
      question,
    );
  }
});

test("profile answers remain grounded: missing data is not invented", () => {
  const { answer } = respond("student id ko");
  assert.match(answer, /not listed/i);
  assert.doesNotMatch(answer, /\d{6,}/);
  const missingMiddleName = buildBorrowerAssistantResponse({
    intent: "my_profile",
    profileField: "middleName",
    personalProfile: { name: "Juan Santos Dela Cruz" },
    language: "filipino",
  });
  assert.equal(
    missingMiddleName.answer,
    "Walang naka-save na middle name sa Lendy profile mo.",
  );
});

test("regressions: existing intents unchanged", () => {
  assert.equal(intentOf("what items are available?"), "available_items");
  assert.equal(intentOf("how do I borrow an item"), "how_to_borrow");
  assert.equal(intentOf("show my loans"), "my_loans");
  assert.equal(intentOf("anong items ang under maintenance"), "maintenance_items");
  assert.equal(intentOf("is the Canon R50 available"), "item_status");
  assert.equal(intentOf("what is the weather today"), "unknown");
  assert.equal(intentOf("tell me a joke"), "unknown");
  assert.equal(borrowerProfileField("my gender"), "gender");
});
// ---------------------------------------------------------------------------
// Borrowing summary, due soon, "borrowed today" choices, WHAT/WHERE/HOW questions
// ---------------------------------------------------------------------------
const { buildBorrowerChoices, loansForFilter } = require("./borrower-assistant");

const TODAY = "2026-12-01";
const noon = (date) => Date.parse(`${date}T12:00:00+08:00`);
const summaryLoans = [
  // current: borrowed + due soon (2 days away)
  { id: "a", name: "Canon R50", equipmentId: "eq1", status: "approved", checkedOutAt: noon("2026-12-01"), start: "2026-12-01", end: "2026-12-03" },
  // approved but not yet checked out; not counted as current borrowed
  { id: "b", name: "Epson X49", equipmentId: "eq2", status: "approved", start: "2026-12-01", end: "2026-12-10" },
  // current: return pending and overdue
  { id: "c", name: "Dell Latitude", equipmentId: "eq3", status: "return_pending", checkedOutAt: noon("2026-11-20"), start: "2026-11-20", end: "2026-11-28" },
  // returned
  { id: "d", name: "Canon R50", equipmentId: "eq1", status: "returned", checkedOutAt: noon("2026-11-01"), start: "2026-11-01", end: "2026-11-05" },
  { id: "e", name: "Epson X49", equipmentId: "eq2", status: "returned", checkedOutAt: noon("2026-11-02"), start: "2026-11-02", end: "2026-11-06" },
  // not counted anywhere
  { id: "f", name: "Camera Two", equipmentId: "eq4", status: "pending", start: "2026-12-05", end: "2026-12-06" },
  { id: "g", name: "Camera Two", equipmentId: "eq4", status: "rejected", start: "2026-11-05", end: "2026-11-06" },
];
const ask = (q, extra = {}) => {
  const classified = fallbackBorrowerIntent(q, equipment);
  return {
    classified,
    reply: buildBorrowerAssistantResponse({
      ...classified,
      question: q,
      equipment,
      activeLoans: summaryLoans.filter((l) => ["approved", "return_pending"].includes(l.status)),
      personalLoans: summaryLoans,
      language: borrowerAnswerLanguage(q),
      today: TODAY,
      ...extra,
    }),
  };
};

test("loan counts match the Profile 'Borrowing summary' rules", () => {
  assert.equal(loansForFilter(summaryLoans, "current", TODAY).length, 2);
  assert.equal(loansForFilter(summaryLoans, "returned", TODAY).length, 2);
  assert.equal(loansForFilter(summaryLoans, "total", TODAY).length, 4);
  assert.equal(loansForFilter(summaryLoans, "due_soon", TODAY).length, 1);
  assert.equal(loansForFilter(summaryLoans, "overdue", TODAY).length, 1);
  assert.equal(loansForFilter(summaryLoans, "pending", TODAY).length, 1);
  assert.equal(loansForFilter(summaryLoans, "borrowed_today", TODAY).length, 1);

  const summary = buildBorrowerAssistantResponse({
    intent: "my_borrowing_summary",
    loanFilter: "all",
    personalLoans: summaryLoans,
    language: "english",
    today: TODAY,
  });
  assert.match(summary.answer, /Overdue: 1/);
  assert.doesNotMatch(summary.answer, /Due soon:/);
});

test("'how many total borrowed' answers with the user's own total", () => {
  for (const q of ["how many total borrowed", "How many total borrowed do I have?", "ilan total borrowed ko", "ilan ang nahiram ko"]) {
    const { classified, reply } = ask(q);
    if (q === "ilan ang nahiram ko") {
      assert.equal(classified.loanFilter, "total", q);
    } else {
      assert.equal(classified.intent, "my_borrowing_summary", q);
      assert.equal(classified.loanFilter, "total", q);
    }
    assert.match(reply.answer, /\b4\b/, q);
    assert.deepEqual(reply.items, [], q);
  }
});

test("'how many' due soon / returned / current / overdue", () => {
  assert.match(ask("how many items are due soon?").reply.answer, /\b1 item due soon/);
  assert.match(ask("ilan ang due soon ko?").reply.answer, /\b1 item due soon/);
  assert.match(ask("how many returned?").reply.answer, /returned 2 items/);
  assert.match(ask("how many current borrowed").reply.answer, /2 borrowed items/);
  assert.match(ask("how many overdue items do I have").reply.answer, /1 overdue item/);
});

test("the due soon count offers a button to see the items", () => {
  const { reply } = ask("how many due soon");
  assert.deepEqual(reply.choices.map((c) => c.question), ["Show my due soon items"]);
  assert.equal(intentOf("Show my due soon items"), "my_loan_items");
  assert.equal(fallbackBorrowerIntent("Show my due soon items", equipment).loanFilter, "due_soon");
});

test("asking to see due soon items returns item cards with due dates", () => {
  for (const q of ["gusto ko makita mga items na due soon", "show me the items that are due soon", "due soon items", "ipakita ang due soon"]) {
    const { classified, reply } = ask(q);
    assert.equal(classified.intent, "my_loan_items", q);
    assert.equal(classified.loanFilter, "due_soon", q);
    assert.deepEqual(reply.items.map((i) => i.id), ["eq1"], q);
    assert.equal(reply.items[0].dueDate, "2026-12-03", q);
    assert.equal(reply.items[0].status, "Borrowed", q);
  }
});

test("the borrowed-today question must be made specific with choices", () => {
  for (const q of ["borrowed items today", "Borrowed item today", "borrowed today", "hiram ngayon"]) {
    const { classified, reply } = ask(q);
    assert.equal(classified.intent, "borrowed_today_choice", q);
    assert.equal(reply.choices.length, 2, q);
    assert.deepEqual(reply.items, [], q);
  }
  assert.deepEqual(
    ask("borrowed items today").reply.choices.map((c) => c.label),
    ["Wanna borrow an item today?", "Wanna see the borrowed item today?"],
  );
});

test("choosing 'Wanna borrow an item today?' lists available items", () => {
  const { classified, reply } = ask("Wanna borrow an item today?", {
    activeLoans: [summaryLoans[0]],
  });
  assert.equal(classified.intent, "available_items");
  assert.ok(reply.items.length > 0);
  assert.ok(reply.items.every((i) => i.status === "Available"));
});

test("choosing 'Wanna see the borrowed item today?' lists what was checked out today", () => {
  for (const q of ["Wanna see the borrowed item today?", "what did I borrow today", "Gusto mo bang makita ang hiniram ko ngayon?"]) {
    const { classified, reply } = ask(q);
    assert.equal(classified.intent, "my_loan_items", q);
    assert.equal(classified.loanFilter, "borrowed_today", q);
    assert.deepEqual(reply.items.map((i) => i.id), ["eq1"], q);
  }
});

test("borrowed today with nothing checked out is accurate and offers to borrow", () => {
  const { reply } = ask("Wanna see the borrowed item today?", {
    personalLoans: [summaryLoans[3]],
    activeLoans: [],
  });
  assert.deepEqual(reply.items, []);
  assert.match(reply.answer, /haven't borrowed any item today/);
  assert.deepEqual(reply.choices.map((c) => c.label), ["Wanna borrow an item today?"]);
});

test("approved-but-not-picked-up items are not reported as borrowed today", () => {
  const { reply } = ask("Wanna see the borrowed item today?", {
    personalLoans: [summaryLoans[1]],
  });
  assert.deepEqual(reply.items, []);
  assert.match(reply.answer, /haven't checked out anything today/);
});

test("WHAT / WHERE / HOW / HOW LONG questions", () => {
  assert.equal(intentOf("where is the Canon R50?"), "item_location");
  assert.match(ask("where is the Canon R50?").reply.answer, /Room 1/);
  assert.match(ask("saan makikita ang projector").reply.answer, /Room 2/);
  assert.equal(intentOf("how long can I borrow an item?"), "borrow_rules");
  assert.match(ask("how long can I borrow an item?").reply.answer, /14 days/);
  assert.equal(intentOf("gaano katagal puwede humiram"), "borrow_rules");
  assert.match(ask("how long do I have to return?").reply.answer, /2 days left/);
  assert.equal(intentOf("what categories do you have?"), "inventory_categories");
  assert.match(ask("what categories do you have?").reply.answer, /Camera — 2 items/);
  assert.equal(intentOf("how many cameras do you have?"), "inventory_count");
  assert.equal(intentOf("how do I return an item?"), "app_guide");
  assert.equal(intentOf("what does due soon mean?"), "app_guide");
  assert.equal(intentOf("how many cameras can I borrow?"), "available_items");
});

test("summary and choices never read other borrowers' data", () => {
  const choices = buildBorrowerChoices({
    intent: "my_borrowing_summary",
    loanFilter: "all",
    personalLoans: summaryLoans,
    today: TODAY,
  });
  assert.deepEqual(choices.map((c) => c.question), [
    "Show my due soon items",
    "Show my current borrowed items",
    "Show my overdue items",
  ]);
});
