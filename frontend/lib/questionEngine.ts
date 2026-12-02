// lib/questionEngine.ts
//
// Drives the intake wizard. Deliberately NOT an LLM — every question here is
// pre-scripted, so intake costs zero API tokens. Branching happens by
// reading earlier answers (e.g. category) and picking the next section.

export type Question = {
  key: string; // maps to a Case model field, dot-path for nested (e.g. "jurisdiction.state")
  section: string; // for the progress sidebar
  prompt: string;
  type: "text" | "textarea" | "select" | "date" | "checkbox_group" | "party_list" | "evidence_list";
  options?: string[];
  allowUnsure?: boolean; // shows "I'm not sure" — never force an invented answer
  condition?: (answers: Record<string, any>) => boolean;
};

export const SECTIONS = [
  "Basic Information",
  "Your Story",
  "Timeline",
  "Evidence",
  "Current Status",
  "Review",
];

// ---- Stage A: always asked, decides branching ----
const identityQuestions: Question[] = [
  {
    key: "category",
    section: "Basic Information",
    prompt: "Aapka case kis cheez se related hai?",
    type: "select",
    options: ["property", "criminal", "cheque_bounce", "consumer", "family", "contract", "other"],
  },
  {
    key: "role",
    section: "Basic Information",
    prompt: "Aap is case mein kaun hain?",
    type: "select",
    options: ["Plaintiff", "Defendant", "Complainant", "Accused", "Petitioner", "Respondent"],
  },
  {
    key: "jurisdiction.state",
    section: "Basic Information",
    prompt: "Ye case kis state se related hai?",
    type: "text",
  },
  {
    key: "jurisdiction.city",
    section: "Basic Information",
    prompt: "Kaunsa shehar/zilla?",
    type: "text",
    allowUnsure: true,
  },
  {
    key: "stage",
    section: "Basic Information",
    prompt: "Abhi case kis stage par hai?",
    type: "select",
    options: [
      "not_yet_filed",
      "fir_registered",
      "notice_sent",
      "notice_received",
      "case_pending_in_court",
      "other",
    ],
  },
];

// ---- Stage C: narrative, always asked ----
const narrativeQuestions: Question[] = [
  {
    key: "parties",
    section: "Your Story",
    prompt: "Dusri party kaun hai — aapse unka relationship kya hai? (landlord, business partner, neighbour, spouse, stranger, etc.)",
    type: "party_list",
  },
  {
    key: "narrative",
    section: "Your Story",
    prompt: "Apne alfaazon mein bataiye — exactly kya hua tha?",
    type: "textarea",
  },
  {
    key: "claims.oppositeClaim",
    section: "Your Story",
    prompt: "Doosri party ka allegation/claim aapke against kya hai? (agar pata hai)",
    type: "textarea",
    allowUnsure: true,
  },
  {
    key: "claims.userClaim",
    section: "Your Story",
    prompt: "Aapka position/jawab kya hai?",
    type: "textarea",
  },
  {
    key: "amountInvolvedRange",
    section: "Your Story",
    prompt: "Kitna paisa ya property involved hai (approx range)?",
    type: "select",
    options: ["Under ₹50,000", "₹50,000 – ₹5 lakh", "₹5 lakh – ₹50 lakh", "Above ₹50 lakh", "Not applicable"],
    allowUnsure: true,
  },
];

// ---- Category-specific follow-ups (the "question engine brain") ----
const propertyQuestions: Question[] = [
  {
    key: "subCategory",
    section: "Your Story",
    prompt: "Property type kya hai?",
    type: "select",
    options: ["Residential", "Agricultural", "Commercial", "Plot/Land", "Other"],
    condition: (a) => a.category === "property",
  },
  {
    key: "facts.ownershipDocument",
    section: "Your Story",
    prompt: "Ownership document hai — registry, sale deed, ya kuch aur?",
    type: "text",
    allowUnsure: true,
    condition: (a) => a.category === "property",
  },
  {
    key: "facts.possession",
    section: "Your Story",
    prompt: "Property par abhi possession kiske paas hai?",
    type: "text",
    condition: (a) => a.category === "property",
  },
  {
    key: "facts.mutation",
    section: "Your Story",
    prompt: "Mutation/khatauni record update hai?",
    type: "select",
    options: ["Yes", "No", "Not sure"],
    condition: (a) => a.category === "property",
  },
];

const chequeBounceQuestions: Question[] = [
  {
    key: "facts.chequeAmount",
    section: "Your Story",
    prompt: "Cheque ki amount kitni thi?",
    type: "text",
    condition: (a) => a.category === "cheque_bounce",
  },
  {
    key: "facts.chequeDate",
    section: "Your Story",
    prompt: "Cheque par date kya thi?",
    type: "date",
    condition: (a) => a.category === "cheque_bounce",
  },
  {
    key: "facts.presentationDate",
    section: "Your Story",
    prompt: "Bank mein cheque kab present kiya gaya?",
    type: "date",
    allowUnsure: true,
    condition: (a) => a.category === "cheque_bounce",
  },
  {
    key: "facts.dishonourDate",
    section: "Your Story",
    prompt: "Dishonour/memo kab mila?",
    type: "date",
    allowUnsure: true,
    condition: (a) => a.category === "cheque_bounce",
  },
  {
    key: "facts.demandNoticeDate",
    section: "Your Story",
    prompt: "Demand notice kab bheja gaya?",
    type: "date",
    allowUnsure: true,
    condition: (a) => a.category === "cheque_bounce",
  },
];

const criminalQuestions: Question[] = [
  {
    key: "incidentDate",
    section: "Your Story",
    prompt: "Ghatna kab hui thi (approx date)?",
    type: "date",
    condition: (a) => a.category === "criminal",
  },
  {
    key: "jurisdiction.policeStation",
    section: "Your Story",
    prompt: "FIR kaunse police station mein hui (agar hui)?",
    type: "text",
    allowUnsure: true,
    condition: (a) => a.category === "criminal",
  },
  {
    key: "facts.firNumber",
    section: "Your Story",
    prompt: "FIR number pata hai?",
    type: "text",
    allowUnsure: true,
    condition: (a) => a.category === "criminal",
  },
  {
    key: "facts.arrestStatus",
    section: "Your Story",
    prompt: "Koi arrest hui hai is case mein?",
    type: "select",
    options: ["Yes", "No", "Not sure"],
    condition: (a) => a.category === "criminal",
  },
];

// ---- Stage D: evidence, always asked ----
const evidenceQuestions: Question[] = [
  {
    key: "evidence",
    section: "Evidence",
    prompt: "Aapke paas kya kya documents/evidence available hain?",
    type: "evidence_list",
    options: [
      "FIR",
      "Legal Notice",
      "Court Order",
      "Agreement",
      "Sale Deed",
      "Bank Statement",
      "WhatsApp Export",
      "Email",
      "Photo",
      "Other",
    ],
  },
];

// ---- Stage E: actions + goal, always asked ----
const statusQuestions: Question[] = [
  {
    key: "previousLegalAdvice",
    section: "Current Status",
    prompt: "Kya kisi lawyer se pehle baat hui hai? Unhone kya bola?",
    type: "textarea",
    allowUnsure: true,
  },
  {
    key: "desiredOutcome",
    section: "Current Status",
    prompt: "Aap is case mein kya outcome chahte hain?",
    type: "select",
    options: [
      "Compensation chahiye",
      "Case dismiss ho",
      "Property/paisa wapas mile",
      "Reply draft chahiye",
      "Sirf case samajhna hai",
      "Other",
    ],
  },
];

export function getQuestionsForAnswers(answers: Record<string, any>): Question[] {
  const categorySpecific = [
    ...propertyQuestions,
    ...chequeBounceQuestions,
    ...criminalQuestions,
  ].filter((q) => !q.condition || q.condition(answers));

  return [
    ...identityQuestions,
    ...narrativeQuestions,
    ...categorySpecific,
    ...evidenceQuestions,
    ...statusQuestions,
  ];
}
