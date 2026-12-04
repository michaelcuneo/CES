export type BookingQuickActionKey = "sendConfirmation" | "sendReminder" | "sendConsent" | "confirmBooking" | "markAttended";
export type BookingQuickActionDefaults = Record<BookingQuickActionKey, boolean>;
const key = "client-engagement-booking-quick-action-defaults";
export const emptyBookingQuickActions: BookingQuickActionDefaults = {
  sendConfirmation: false, sendReminder: false, sendConsent: false, confirmBooking: false, markAttended: false
};
export const allBookingQuickActions: BookingQuickActionDefaults = {
  sendConfirmation: true, sendReminder: true, sendConsent: true, confirmBooking: true, markAttended: false
};
export function readBookingQuickActionDefaults(): BookingQuickActionDefaults {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { ...emptyBookingQuickActions };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...emptyBookingQuickActions };
    const values = parsed as Record<string, unknown>;
    const next = { ...emptyBookingQuickActions };
    for (const action of Object.keys(next) as BookingQuickActionKey[]) if (typeof values[action] === "boolean") next[action] = values[action] as boolean;
    // Confirmed and attended are mutually exclusive; never silently make both true.
    if (next.confirmBooking && next.markAttended) next.markAttended = false;
    return next;
  } catch { return { ...emptyBookingQuickActions }; }
}
export function saveBookingQuickActionDefaults(values: BookingQuickActionDefaults) {
  const safe = { ...values, markAttended: values.confirmBooking ? false : values.markAttended };
  window.localStorage.setItem(key, JSON.stringify(safe));
  window.dispatchEvent(new Event("booking-quick-action-defaults-changed"));
}
export function resetBookingQuickActionDefaults() {
  window.localStorage.removeItem(key);
  window.dispatchEvent(new Event("booking-quick-action-defaults-changed"));
}
