import { useSyncExternalStore } from "react";
import { getBookings, subscribeToBookings } from "../services/bookings/bookingStore";

export function useBookings() {
  return useSyncExternalStore(subscribeToBookings, getBookings, getBookings);
}
