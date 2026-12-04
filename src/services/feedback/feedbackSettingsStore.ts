export type FeedbackTiming = "Manual" | "After Attended" | "Same Day" | "Immediately After Session";
export type FeedbackResendLimit = "1" | "2" | "3" | "Unlimited";

export interface FeedbackQuestionSet {
  id: string;
  title: string;
  questions: [string, string, string];
  optionalCommentLabel: string;
  active: boolean;
}

export interface FeedbackSettings {
  activeQuestionSetId: string;
  questionSets: FeedbackQuestionSet[];
  formsUrl: string;
  feedbackTemplateId: string;
  availability: {
    createSms: boolean;
    bookings: boolean;
    confirmedBookings: boolean;
    welfareChecks: boolean;
  };
  defaultTiming: FeedbackTiming;
  allowResend: boolean;
  maxResends: FeedbackResendLimit;
  warnIfAlreadySent: boolean;
}

export const feedbackSettingsStorageKey = "client-engagement-feedback-settings";
export const defaultFeedbackFormUrl = "https://forms.office.com/example-feedback";

export const feedbackQuestionSets: FeedbackQuestionSet[] = [
  {
    id: "support-clarity",
    title: "Option 1 — Support & Clarity",
    questions: [
      "How supported did you feel?",
      "How clear are your next steps?",
      "How helpful was the session?"
    ],
    optionalCommentLabel: "Anything else?",
    active: false
  },
  {
    id: "respect-understanding",
    title: "Option 2 — Respect & Understanding",
    questions: [
      "How well did you feel listened to?",
      "How easy was the information to understand?",
      "How useful was the support provided?"
    ],
    optionalCommentLabel: "Anything else?",
    active: false
  },
  {
    id: "confidence-outcomes",
    title: "Option 3 — Confidence & Outcomes",
    questions: [
      "How confident do you feel about what to do next?",
      "How much clearer is your situation now?",
      "How helpful was today’s session?"
    ],
    optionalCommentLabel: "Anything else?",
    active: false
  },
  {
    id: "community-service",
    title: "Option 4 — Community Service Style",
    questions: [
      "How well did the service meet your needs?",
      "How safe and supported did you feel?",
      "How useful was the support today?"
    ],
    optionalCommentLabel: "Anything else?",
    active: false
  },
  {
    id: "simple-mobile",
    title: "Option 5 — Simple & Mobile Friendly",
    questions: [
      "How was your session today?",
      "How clear are your next steps?",
      "How supported did you feel?"
    ],
    optionalCommentLabel: "Anything else?",
    active: true
  }
];

export function defaultFeedbackSettings(): FeedbackSettings {
  const activeQuestionSetId = "simple-mobile";
  return {
    activeQuestionSetId,
    questionSets: feedbackQuestionSets.map((set) => ({
      ...set,
      questions: [...set.questions] as FeedbackQuestionSet["questions"],
      active: set.id === activeQuestionSetId
    })),
    formsUrl: defaultFeedbackFormUrl,
    feedbackTemplateId: "T-4",
    availability: {
      createSms: true,
      bookings: true,
      confirmedBookings: true,
      welfareChecks: true
    },
    defaultTiming: "Manual",
    allowResend: true,
    maxResends: "1",
    warnIfAlreadySent: true
  };
}

function isFeedbackTiming(value: unknown): value is FeedbackTiming {
  return ["Manual", "After Attended", "Same Day", "Immediately After Session"].includes(String(value));
}

function isResendLimit(value: unknown): value is FeedbackResendLimit {
  return ["1", "2", "3", "Unlimited"].includes(String(value));
}

export function getFeedbackSettings(): FeedbackSettings {
  const defaults = defaultFeedbackSettings();
  const stored = window.localStorage.getItem(feedbackSettingsStorageKey);
  if (!stored) {
    const legacy = window.localStorage.getItem("client-engagement-communication-settings");
    if (!legacy) return defaults;
    const parsedLegacy: unknown = JSON.parse(legacy);
    if (!parsedLegacy || typeof parsedLegacy !== "object") {
      throw new Error("Saved communication settings are invalid.");
    }
    const settings = parsedLegacy as Record<string, unknown>;
    const feedback = settings.feedback && typeof settings.feedback === "object"
      ? settings.feedback as Record<string, unknown>
      : {};
    return {
      ...defaults,
      formsUrl: typeof settings.feedbackUrl === "string" ? settings.feedbackUrl : defaults.formsUrl,
      allowResend: typeof feedback["Allow staff to resend feedback SMS"] === "boolean"
        ? feedback["Allow staff to resend feedback SMS"] as boolean
        : defaults.allowResend,
      maxResends: isResendLimit(settings.maxResends) ? settings.maxResends : defaults.maxResends
    };
  }

  const parsed: unknown = JSON.parse(stored);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Saved Feedback settings are invalid. Reset Communication settings to continue.");
  }
  const candidate = parsed as Partial<FeedbackSettings>;
  const availability = candidate.availability;
  if (
    typeof candidate.activeQuestionSetId !== "string" ||
    typeof candidate.formsUrl !== "string" ||
    typeof candidate.feedbackTemplateId !== "string" ||
    !isFeedbackTiming(candidate.defaultTiming) ||
    typeof candidate.allowResend !== "boolean" ||
    !isResendLimit(candidate.maxResends) ||
    typeof candidate.warnIfAlreadySent !== "boolean" ||
    !availability ||
    typeof availability.createSms !== "boolean" ||
    typeof availability.bookings !== "boolean" ||
    typeof availability.confirmedBookings !== "boolean" ||
    typeof availability.welfareChecks !== "boolean"
  ) {
    throw new Error("Saved Feedback settings are incomplete. Reset Communication settings to continue.");
  }
  if (!defaults.questionSets.some((set) => set.id === candidate.activeQuestionSetId)) {
    throw new Error("The active Feedback Question Set is invalid. Reset Communication settings to continue.");
  }

  return {
    ...defaults,
    ...candidate,
    questionSets: defaults.questionSets.map((set) => ({
      ...set,
      active: set.id === candidate.activeQuestionSetId
    })),
    availability: { ...availability }
  };
}

export function saveFeedbackSettings(settings: FeedbackSettings) {
  window.localStorage.setItem(feedbackSettingsStorageKey, JSON.stringify(settings));
}
