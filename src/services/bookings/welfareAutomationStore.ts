import { getBookings, updateBooking } from "./bookingStore";
import { bookingDateKey } from "../../utils/bookingFormat";

// Demo-only transitions, evaluated when the application loads.
// No real SMS is sent: follow-up communications require approved production services.
export type WelfareAutomationRules = {
  pendingNoShowAfter: "Off" | "End of day" | "24 hours" | "48 hours";
  noShowWelfareAfter: "Off" | "3 days" | "7 days";
  welfareCloseAfter: "Off" | "3 days" | "7 days" | "14 days";
  welfareSmsAction: "Off" | "Prepare SMS for staff review";
  rebookingCountsAsNoShow: boolean;
  welfareRebookWithinDays: number;
};
const key = "ces-welfare-automation-rules";
export const defaultWelfareAutomationRules: WelfareAutomationRules = {
  pendingNoShowAfter: "End of day",
  noShowWelfareAfter: "Off",
  welfareCloseAfter: "Off",
  welfareSmsAction: "Prepare SMS for staff review",
  rebookingCountsAsNoShow: false,
  welfareRebookWithinDays: 14
};
const finalActions = /Rebook completed|Client responded|Welfare closed|No further action|Welfare follow-up closed automatically/i;
export function isActiveNoShow(booking: import("../../types").Booking) {
  return booking.status === "No Show" && !booking.welfareFollowUp &&
    !(booking.welfareHistory ?? []).some(entry => finalActions.test(entry.action) || entry.action === "Welfare follow-up queued");
}
export function readWelfareAutomationRules(): WelfareAutomationRules {
  try {
    const data = JSON.parse(window.localStorage.getItem(key) ?? "{}") as Partial<WelfareAutomationRules>;
    return {
      pendingNoShowAfter: ["Off","End of day","24 hours","48 hours"].includes(data.pendingNoShowAfter ?? "") ? data.pendingNoShowAfter! : defaultWelfareAutomationRules.pendingNoShowAfter,
      noShowWelfareAfter: ["Off","3 days","7 days"].includes(data.noShowWelfareAfter ?? "") ? data.noShowWelfareAfter! : defaultWelfareAutomationRules.noShowWelfareAfter,
      welfareCloseAfter: ["Off","3 days","7 days","14 days"].includes(data.welfareCloseAfter ?? "") ? data.welfareCloseAfter! : defaultWelfareAutomationRules.welfareCloseAfter,
      welfareSmsAction: ["Off","Prepare SMS for staff review"].includes(data.welfareSmsAction ?? "") ? data.welfareSmsAction! : defaultWelfareAutomationRules.welfareSmsAction,
      rebookingCountsAsNoShow: !!data.rebookingCountsAsNoShow,
      welfareRebookWithinDays: [3,7,14,21,30,60].includes(Number(data.welfareRebookWithinDays)) ? Number(data.welfareRebookWithinDays) : 14
    };
  } catch { return { ...defaultWelfareAutomationRules }; }
}
export function saveWelfareAutomationRules(rules: WelfareAutomationRules) {
  window.localStorage.setItem(key, JSON.stringify(rules));
}
export function applyWelfareAutomationRules(now = new Date()) {
  const rules = readWelfareAutomationRules();
  const today = bookingDateKey(`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`);
  for (const booking of getBookings()) {
    const date = bookingDateKey(booking.date);
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue;
    const start = new Date(`${date}T${booking.time || "00:00"}:00`);
    if (!Number.isFinite(start.getTime())) continue;
    const ageHours = (now.getTime() - start.getTime()) / 3600000;
    if (booking.status === "Pending" && rules.pendingNoShowAfter !== "Off" &&
      (rules.pendingNoShowAfter === "End of day" ? date < today : ageHours >= (rules.pendingNoShowAfter === "24 hours" ? 24 : 48))) {
      updateBooking(booking.id, {
        status: "No Show",
        noShowReason: "No attendance outcome recorded by configured deadline",
        welfareHistory: [...(booking.welfareHistory ?? []), { at: now.toISOString(), action: "Automatic No Show", details: "Demo transition; staff may correct the attendance outcome" }]
      });
    } else if (isActiveNoShow(booking) && rules.noShowWelfareAfter !== "Off" &&
      ageHours >= (rules.noShowWelfareAfter === "3 days" ? 72 : 168) &&
      !getBookings().some(other => other.id !== booking.id && other.clientId === booking.clientId && other.createdAt &&
        new Date(other.createdAt).getTime() > start.getTime() && other.status !== "Cancelled")) {
      updateBooking(booking.id, {
        welfareFollowUp: true,
        welfareHistory: [...(booking.welfareHistory ?? []), {
          at: now.toISOString(), action: "Welfare follow-up queued",
          details: rules.welfareSmsAction === "Prepare SMS for staff review"
            ? "Draft welfare SMS requested for staff review; no SMS has been sent"
            : "Welfare review task queued; no SMS has been sent"
        }]
      });
    } else if (booking.welfareFollowUp && rules.welfareCloseAfter !== "Off") {
      const queued = [...(booking.welfareHistory ?? [])].reverse().find(entry => entry.action === "Welfare follow-up queued" || entry.action === "Welfare started");
      if (!queued) continue;
      const ageDays = (now.getTime() - new Date(queued.at).getTime()) / 86400000;
      const limit = Number(rules.welfareCloseAfter.split(" ")[0]);
      if (Number.isFinite(ageDays) && ageDays >= limit) {
        updateBooking(booking.id, {
          welfareFollowUp: false,
          welfareHistory: [...(booking.welfareHistory ?? []), {
            at: now.toISOString(), action: "Welfare follow-up closed automatically",
            details: "Closed in active demo queue after configured timeframe; historical record retained for reporting and review"
          }]
        });
      }
    }
  }
}
