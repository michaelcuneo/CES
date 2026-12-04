import { useSyncExternalStore } from "react";
import { getCommunicationRecords, subscribeToCommunicationRecords } from "../services/sms/communicationStore";

export function useCommunicationRecords() {
  return useSyncExternalStore(subscribeToCommunicationRecords, getCommunicationRecords, getCommunicationRecords);
}
