import type { Booking } from "../../types";
import { getBookings, updateBooking } from "./bookingStore";
import { sameSelfBookingPerson } from "./selfBookingStore";

export type SafetyAction = "flag" | "restrict" | "clear";

/** Restriction is explicit: a Safety flag alone must not prevent self-booking. */
export function safetyBookingRestriction(details:{name:string;mobile:string;dob?:string}):boolean {
  return getBookings().some(booking =>
    booking.safetyConcern === true &&
    booking.safetyRestrictSelfBooking === true &&
    sameSelfBookingPerson(details,{
      name:booking.clientName,
      mobile:booking.clientMobile??"",
      dob:booking.clientDob
    }));
}

/** A single client decision applies to all their appointments, not merely one session. */
export function applySafetyAction(booking:Booking, action:SafetyAction) {
  const peers=getBookings().filter(item=>item.clientId===booking.clientId);
  const now=new Date().toISOString();
  const isActive=action!=="clear";
  const isRestricted=action==="restrict";
  const activity=action==="restrict"?"Safety flagged — restrict further self-booking":
    action==="flag"?"Safety flagged — staff alert only":"Safety concern cleared — self-booking restriction lifted";
  for(const item of peers){
    updateBooking(item.id,{
      safetyConcern:isActive,
      safetyRestrictSelfBooking:isRestricted,
      welfareHistory:[...(item.welfareHistory??[]),{at:now,action:activity}]
    });
  }
}

/** Prototype staff action selector; never disclose staff-only reasons on the public portal. */
export function requestSafetyAction(clientName:string):SafetyAction|null {
  const choice=window.prompt(
    "Safety for "+clientName+"\n\n1 — Flag only (staff alert; self-booking remains allowed)\n2 — Flag AND restrict further self-booking (client offered phone/email alternative)\n3 — Clear active safety concern and lift safety booking restriction\n\nEnter 1, 2 or 3:",
    "1"
  );
  if(choice===null)return null;
  if(choice.trim()==="1")return "flag";
  if(choice.trim()==="2")return "restrict";
  if(choice.trim()==="3")return "clear";
  window.alert("No safety changes saved. Choose 1, 2 or 3.");
  return null;
}
