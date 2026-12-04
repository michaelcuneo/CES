import { getFeedbackSettings } from "./feedbackSettingsStore";

export interface FeedbackLinkRequest {
  clientId?: string;
  bookingId?: string;
  welfareCheckId?: string;
}

export interface FeedbackFormsAdapter {
  createFeedbackLink(input: FeedbackLinkRequest): Promise<{ url: string }>;
}

// Prototype adapter only.
// Production: Microsoft Forms link generation/selection, delivered through SMS.
export const feedbackFormsService: FeedbackFormsAdapter = {
  async createFeedbackLink() {
    return { url: getFeedbackSettings().formsUrl };
  }
};

export async function getConfiguredFeedbackLink(input: FeedbackLinkRequest = {}) {
  return (await feedbackFormsService.createFeedbackLink(input)).url;
}
