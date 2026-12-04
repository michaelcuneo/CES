export const confirmedActionLabels = ["Mark Attended","Send Feedback Request","No Show","Rebook","Welfare Check","Book Next FC Session","Cancel Appointment","Safety"] as const;
export type ConfirmedAction = typeof confirmedActionLabels[number];
const storageKey = "client-engagement-confirmed-action-defaults";
export function readConfirmedActionDefaults(): ConfirmedAction[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((item): item is ConfirmedAction => confirmedActionLabels.some((label) => label === item));
    }
  } catch { /* Use safe defaults */ }
  return [];
}
export function saveConfirmedActionDefaults(actions: ConfirmedAction[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(actions));
}
export type ConfirmedRules = { feedbackAfterAttendance: "Off" | "Prepare feedback request"; nextSessionStatus: "Pending" | "Confirmed" };
const ruleKey = "client-engagement-confirmed-rules";
export function readConfirmedRules(): ConfirmedRules {
  try {
    const raw = window.localStorage.getItem(ruleKey);
    if (raw) {
      const data = JSON.parse(raw) as Partial<ConfirmedRules>;
      return { feedbackAfterAttendance: data.feedbackAfterAttendance === "Prepare feedback request" ? "Prepare feedback request" : "Off", nextSessionStatus: data.nextSessionStatus === "Pending" ? "Pending" : "Confirmed" };
    }
  } catch { /* Ignore invalid demo data */ }
  return { feedbackAfterAttendance: "Off", nextSessionStatus: "Confirmed" };
}
export function saveConfirmedRules(rules: ConfirmedRules) {
  window.localStorage.setItem(ruleKey, JSON.stringify(rules));
}
