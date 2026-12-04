export interface SmsMessage {
  to: string;
  body: string;
  category: string;
}

export interface SmsAdapter {
  send(message: SmsMessage): Promise<{ messageId: string; status: "sent" }>;
}

// Prototype adapter only.
// Production: replace with an Anglicare-approved SMS provider.
export const smsService: SmsAdapter = {
  async send() {
    return { messageId: "mock-sms-message", status: "sent" };
  }
};
