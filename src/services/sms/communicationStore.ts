import { communicationRecords as initialRecords } from "../../data/dummyData";
import type { CommunicationRecord } from "../../types";

const storageKey = "client-engagement-communications";
const listeners = new Set<() => void>();
let currentRecords: CommunicationRecord[] | undefined;

function isCommunicationRecord(value: unknown): value is CommunicationRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === "string" &&
    typeof record.recipientName === "string" &&
    typeof record.recipientNumber === "string" &&
    (record.channel === "SMS" || record.channel === "Email") &&
    (record.direction === "Sent" || record.direction === "Received") &&
    typeof record.title === "string" &&
    typeof record.timestamp === "string" &&
    typeof record.status === "string" &&
    typeof record.staff === "string";
}

export function getCommunicationRecords() {
  if (currentRecords) return currentRecords;
  const stored = window.localStorage.getItem(storageKey);
  if (!stored) {
    currentRecords = [...initialRecords];
    return currentRecords;
  }
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isCommunicationRecord)) {
    throw new Error("Saved communication history is invalid. Clear the local communication data to continue.");
  }
  currentRecords = parsed;
  return currentRecords;
}

export function subscribeToCommunicationRecords(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function persist(records: CommunicationRecord[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(records));
  currentRecords = records;
  listeners.forEach((listener) => listener());
}

export function recordCommunication(record: CommunicationRecord) {
  const records = getCommunicationRecords();
  if (records.some((item) => item.id === record.id)) {
    throw new Error(`Communication record ${record.id} already exists.`);
  }
  persist([record, ...records]);
}

export function updateCommunication(recordId: string, changes: Partial<CommunicationRecord>) {
  const records = getCommunicationRecords();
  if (!records.some((record) => record.id === recordId)) {
    throw new Error(`Communication record ${recordId} was not found.`);
  }
  persist(records.map((record) => record.id === recordId ? { ...record, ...changes } : record));
}
