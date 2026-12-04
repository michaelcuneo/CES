export interface OutlookCalendarAdapter {
  reserveSlot(input: {
    clientName: string;
    start: string;
    status: "Pending" | "Confirmed";
  }): Promise<{ eventId: string }>;
}

// Prototype adapter only.
// Production: Microsoft Graph + Anglicare-approved Microsoft Entra ID authentication.
export const outlookService: OutlookCalendarAdapter = {
  async reserveSlot() {
    return { eventId: "mock-outlook-event" };
  }
};
