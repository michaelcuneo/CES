// Browser-only demo/test environments. Never connect these controls to live client data.
export type DemoEnvironment = "samples" | "clean" | "practice";
const modeKey = "ces-demo-environment";
const backupKey = "ces-main-environment-backup";
const testClientsKey = "ces-test-clients";
export const practiceStart = "2026-10-01";
export const practiceEnd = "2026-12-31";
export const demoBookingLimit = 50;
export function demoToday(): Date { return demoEnvironment() === "practice" ? new Date("2026-10-01T12:00:00") : new Date(); }
export function withinPracticeDates(date: string): boolean { return demoEnvironment() !== "practice" || (date >= practiceStart && date <= practiceEnd); }
const managedKeys = ["ces-self-booking-published-history", "ces-self-booking-access", "client-engagement-bookings", "client-engagement-communications", "client-engagement-cds-links", "client-engagement-self-booking-demo", testClientsKey];
const practiceDefaults = { enabled: false, showInSidebar: true, availableWeekdays: [1,2,3,4,5], minimumNoticeDays: 3, bookingWindowDays: 14, reminderEnabled: true, reminderTiming: "1 day before", released: [] };
export function demoEnvironment(): DemoEnvironment {
  if (typeof window === "undefined") return "samples";
  const mode = window.localStorage.getItem(modeKey);
  return mode === "clean" || mode === "practice" ? mode : "samples";
}
export function isIsolatedDemo() { return demoEnvironment() !== "samples"; }
export function readTestClients(): import("../../types").Client[] {
  try { const values = JSON.parse(window.localStorage.getItem(testClientsKey) ?? "[]");
    return Array.isArray(values) ? values : []; } catch { return []; }
}
export function recordTestClient(client: import("../../types").Client) {
  if (!isIsolatedDemo()) return;
  const values = readTestClients();
  const index = values.findIndex(item => item.id === client.id);
  if (index >= 0) values[index] = { ...values[index], ...client };
  else { if (values.length >= demoClientLimit) throw new Error("This demo test is limited to 50 client records. Reset Demo Data to start another test."); values.push(client); }
  window.localStorage.setItem(testClientsKey, JSON.stringify(values));
}
function snapshot() {
  return Object.fromEntries(managedKeys.map(key => [key, window.localStorage.getItem(key)]));
}
function restore(values: Record<string,string|null>) {
  for(const key of managedKeys) {
    const value = values[key];
    if(value === null || value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key,value);
  }
}
function clearTestData() {
  window.localStorage.removeItem("ces-self-booking-published-history");
  window.localStorage.removeItem("ces-self-booking-access");
  window.localStorage.setItem("client-engagement-bookings", "[]");
  window.localStorage.setItem("client-engagement-communications", "[]");
  window.localStorage.removeItem("client-engagement-cds-links");
  window.localStorage.setItem(testClientsKey,"[]");
  const existing = window.localStorage.getItem("client-engagement-self-booking-demo");
  try {
    const preferences = existing ? JSON.parse(existing) : practiceDefaults;
    window.localStorage.setItem("client-engagement-self-booking-demo", JSON.stringify({ ...preferences, released: [] }));
  } catch {
    window.localStorage.setItem("client-engagement-self-booking-demo", JSON.stringify(practiceDefaults));
  }
}
export function resetDemoData() {
  clearTestData();
  if(demoEnvironment() !== "practice") window.localStorage.setItem(modeKey,"clean");
  window.location.reload();
}
export function enterPracticeMode() {
  if(demoEnvironment() === "practice") return;
  window.localStorage.setItem(backupKey,JSON.stringify({ mode: demoEnvironment(), values:snapshot() }));
  clearTestData();
  window.localStorage.setItem(modeKey,"practice");
  window.location.assign("/");
}
export function exitPracticeMode() {
  if(demoEnvironment() !== "practice") return;
  try {
    const backup=JSON.parse(window.localStorage.getItem(backupKey) ?? "{}");
    if(backup.values) restore(backup.values);
    window.localStorage.setItem(modeKey,backup.mode === "clean" ? "clean" : "samples");
  } catch { window.localStorage.setItem(modeKey,"samples"); }
  window.localStorage.removeItem(backupKey);
  window.location.assign("/");
}
export const demoClientLimit=50;
