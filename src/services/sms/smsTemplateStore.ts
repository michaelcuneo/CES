import { smsTemplates } from "../../data/dummyData";
import { defaultFeedbackFormUrl, getFeedbackSettings } from "../feedback/feedbackSettingsStore";
import type { SmsTemplate } from "../../types";

const templatesStorageKey = "client-engagement-sms-templates";
const communicationSettingsKey = "client-engagement-communication-settings";
export { defaultFeedbackFormUrl };

export interface FeedbackCommunicationConfig {
  feedbackUrl: string;
  allowResend: boolean;
  maxResends: "1" | "2" | "3" | "Unlimited";
}

export function getSmsTemplates(): SmsTemplate[] {
  const stored = window.localStorage.getItem(templatesStorageKey);
  if (!stored) return [...smsTemplates];
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every((item) =>
    item && typeof item.id === "string" && typeof item.name === "string" &&
    typeof item.body === "string" && typeof item.active === "boolean" &&
    ["Confirmation", "Reminder", "Welfare", "Consent", "Feedback", "General"].includes(item.category)
  )) {
    throw new Error("Saved SMS templates are invalid. Reset Communication settings to continue.");
  }
  return parsed;
}

export function saveSmsTemplates(templates: SmsTemplate[]) {
  window.localStorage.setItem(templatesStorageKey, JSON.stringify(templates));
}

export function getFeedbackCommunicationConfig(): FeedbackCommunicationConfig {
  const settings = getFeedbackSettings();
  return {
    feedbackUrl: settings.formsUrl,
    allowResend: settings.allowResend,
    maxResends: settings.maxResends
  };
}

export function getFeedbackTemplateEditingAllowed(): boolean {
  const stored = window.localStorage.getItem(communicationSettingsKey);
  if (!stored) return true;
  const parsed: unknown = JSON.parse(stored);
  if (!parsed || typeof parsed !== "object") throw new Error("Saved communication settings are invalid.");
  const settings = parsed as Record<string, unknown>;
  const sms = settings.sms;
  if (!sms || typeof sms !== "object") throw new Error("Saved SMS settings are invalid.");
  const canEdit = (sms as Record<string, unknown>)["Allow staff to edit template message before sending"];
  return typeof canEdit === "boolean" ? canEdit : true;
}
