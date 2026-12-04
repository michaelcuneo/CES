import { useSyncExternalStore } from "react";

export type DashboardItem = {
  id: string;
  label: string;
  description?: string;
  visible: boolean;
};

export type ClientContactDisplay = "Client Name Only" | "Telephone Below Name" | "Telephone Beside Name";
export type DashboardClientLabel = "Financial Counselling" | "FC" | "None";
export type DashboardPreferenceTab = "dashboard-tables" | "default-view" | "personalisation" | "branding-profile";

export type DashboardPreferences = {
  cards: DashboardItem[];
  settingsTabOrder: DashboardPreferenceTab[];
  quickActions: DashboardItem[];
  favouriteShortcut: string;
  showFavouriteAtTop: boolean;
  tables: DashboardItem[];
  rowsPerTable: string;
  dateRange: string;
  site: string;
  staff: string;
  rememberFilters: boolean;
  refresh: string;
  rememberMenuSections: boolean;
  smsMenu: string;
  welfareMenu: string;
  fullMenuLabels: boolean;
  spacing: string;
  cardSize: string;
  showDescriptions: boolean;
  statusColours: boolean;
  showCounts: boolean;
  showAppointmentActions: boolean;
  showUnreadSms: boolean;
  showWelfareAlerts: boolean;
  showSafetyAlerts: boolean;
  colourTheme: string;
  fontOverride: string;
  textSize: string;
  appearanceDensity: string;
  cornerStyle: string;
  cardStyle: string;
  backgroundStyle: string;
  highContrast: boolean;
  increaseTextContrast: boolean;
  reduceDecorativeColour: boolean;
  clientContactDisplay: ClientContactDisplay;
  clientLabel: DashboardClientLabel;
  showClientTelephoneNumbers: boolean;
  showClientEmail: boolean;
  showClientAdditionalTitle: boolean;
};

const storageKey = "client-engagement-dashboard-preferences";
const defaultSettingsTabOrder: DashboardPreferenceTab[] = ["dashboard-tables", "default-view", "personalisation", "branding-profile"];
const cardDefaults: DashboardItem[] = [
  { id: "pending", label: "Pending Bookings", description: "Shows appointments still requiring action.", visible: true },
  { id: "confirmed", label: "Confirmed Bookings", description: "Shows confirmed appointments.", visible: true },
  { id: "no-shows", label: "No Shows", description: "Shows missed appointments requiring review.", visible: true },
  { id: "welfare", label: "Welfare", description: "Shows open welfare activity.", visible: true }
];
const panelDefaults: DashboardItem[] = [
  { id: "appointments", label: "Today's Appointments", visible: true },
  { id: "alerts", label: "SMS & Alerts", description: "Unread messages, outstanding welfare and safety alerts.", visible: true }
];
const quickActionDefaults = ["Create SMS", "Create Booking", "Open Pending Bookings", "Open Confirmed Bookings", "Open Welfare", "Open Reporting"]
  .map((label, index) => ({ id: `quick-action-${index + 1}`, label, visible: true }));

export function defaultDashboardPreferences(): DashboardPreferences {
  return {
    cards: cardDefaults.map((item) => ({ ...item })),
    settingsTabOrder: [...defaultSettingsTabOrder],
    quickActions: quickActionDefaults.map((item) => ({ ...item })),
    favouriteShortcut: "Create SMS",
    showFavouriteAtTop: true,
    tables: panelDefaults.map((item) => ({ ...item })),
    rowsPerTable: "5",
    dateRange: "Today",
    site: "My site",
    staff: "Me",
    rememberFilters: true,
    refresh: "Manual",
    rememberMenuSections: true,
    smsMenu: "Remember last choice",
    welfareMenu: "Remember last choice",
    fullMenuLabels: true,
    spacing: "Comfortable",
    cardSize: "Standard",
    showDescriptions: true,
    statusColours: true,
    showCounts: true,
    showAppointmentActions: true,
    showUnreadSms: true,
    showWelfareAlerts: true,
    showSafetyAlerts: true,
    colourTheme: "default",
    fontOverride: "Theme Default",
    textSize: "Standard",
    appearanceDensity: "Comfortable",
    cornerStyle: "Standard",
    cardStyle: "Bordered",
    backgroundStyle: "Soft",
    highContrast: false,
    increaseTextContrast: true,
    reduceDecorativeColour: false,
    clientContactDisplay: "Telephone Below Name",
    clientLabel: "Financial Counselling",
    showClientTelephoneNumbers: true,
    showClientEmail: false,
    showClientAdditionalTitle: false
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeItems(value: unknown, defaults: DashboardItem[]): DashboardItem[] {
  if (!Array.isArray(value)) return defaults.map((item) => ({ ...item }));
  const validItems = value.filter(isRecord);
  const legacyId = (item: Record<string, unknown>) => typeof item.id === "string"
    ? item.id
    : defaults.find((entry) => entry.label === item.label)?.id;
  const storedById = new Map(validItems
    .filter((item) => legacyId(item) !== undefined && typeof item.visible === "boolean")
    .map((item) => [legacyId(item)!, item.visible as boolean]));
  const defaultById = new Map(defaults.map((item) => [item.id, item]));
  const storedOrder = validItems.map(legacyId).filter((id): id is string => !!id && defaultById.has(id));
  const ids = [...new Set([...storedOrder, ...defaults.map((item) => item.id)])];
  return ids.map((id) => ({ ...defaultById.get(id)!, visible: storedById.get(id) ?? defaultById.get(id)!.visible }));
}

function mergeTabOrder(value: unknown): DashboardPreferenceTab[] {
  if (!Array.isArray(value)) return [...defaultSettingsTabOrder];
  const savedOrder = value.filter((tab): tab is DashboardPreferenceTab => defaultSettingsTabOrder.includes(tab as DashboardPreferenceTab));
  return [...new Set([...savedOrder, ...defaultSettingsTabOrder])];
}

function readPreferences(): DashboardPreferences {
  const defaults = defaultDashboardPreferences();
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return defaults;
    const value: unknown = JSON.parse(stored);
    if (!isRecord(value)) return defaults;
    const merged = { ...defaults };
    const allowedValues: Partial<Record<keyof DashboardPreferences, string[]>> = {
      favouriteShortcut: ["Create SMS", "Create Booking", "Pending Bookings", "Confirmed Bookings", "Welfare", "Reporting"],
      rowsPerTable: ["3", "5", "10"],
      dateRange: ["Today", "Tomorrow", "This Week", "This Month", "All"],
      site: ["My site", "Goulburn", "Yass", "Wagga", "Albury", "All available sites"],
      staff: ["Me", "My team", "All available staff", "Ron Sharma", "Bettina King", "Marisol Kroiter", "Robyn Shepherd", "Margie Tickner", "Chris Heckenberg"],
      refresh: ["Manual", "Every 5 minutes", "Every 10 minutes", "Every 15 minutes"],
      smsMenu: ["Expanded", "Collapsed", "Remember last choice"],
      welfareMenu: ["Expanded", "Collapsed", "Remember last choice"],
      spacing: ["Comfortable", "Compact"],
      cardSize: ["Standard", "Compact"],
      colourTheme: ["default", "ocean", "sage", "lavender", "teal", "rose", "sand", "slate", "forest", "sky"],
      fontOverride: ["Theme Default", "Aptos", "Segoe UI", "Inter", "Arial", "Verdana", "Georgia"],
      textSize: ["Small", "Standard", "Large"],
      appearanceDensity: ["Comfortable", "Compact"],
      cornerStyle: ["Soft", "Standard", "Square"],
      cardStyle: ["Flat", "Soft Shadow", "Bordered"],
      backgroundStyle: ["Very Light", "Soft", "Stronger"],
      clientLabel: ["Financial Counselling", "FC", "None"]
    };
    for (const key of Object.keys(defaults) as (keyof DashboardPreferences)[]) {
      if (key === "cards" || key === "settingsTabOrder" || key === "tables" || key === "quickActions" || key === "clientContactDisplay") continue;
      const candidate = value[key];
      const allowed = allowedValues[key];
      if (typeof candidate === typeof defaults[key] && (typeof candidate !== "string" || !allowed || allowed.includes(candidate))) {
        (merged as unknown as Record<string, unknown>)[key] = candidate;
      }
    }
    if (value.clientContactDisplay === "Client Name Only" || value.clientContactDisplay === "Telephone Below Name" || value.clientContactDisplay === "Telephone Beside Name") {
      merged.clientContactDisplay = value.clientContactDisplay;
    }
    merged.cards = mergeItems(value.cards, defaults.cards);
    merged.settingsTabOrder = mergeTabOrder(value.settingsTabOrder);
    merged.tables = mergeItems(value.tables, defaults.tables);
    merged.quickActions = mergeItems(value.quickActions, defaults.quickActions);
    return merged;
  } catch {
    return defaults;
  }
}

let currentPreferences: DashboardPreferences | undefined;
const listeners = new Set<() => void>();

export function getDashboardPreferences() {
  currentPreferences ??= readPreferences();
  return currentPreferences;
}

export function subscribeToDashboardPreferences(listener: () => void) {
  listeners.add(listener);
  function handleStorage(event: StorageEvent) {
    if (event.key !== storageKey) return;
    currentPreferences = readPreferences();
    listeners.forEach((subscriber) => subscriber());
  }
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function updateDashboardPreferences(changes: Partial<DashboardPreferences>) {
  const updated = { ...getDashboardPreferences(), ...changes };
  currentPreferences = updated;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    // Keep in-memory preference updates usable when browser storage is unavailable.
  }
  listeners.forEach((listener) => listener());
  return updated;
}

export function resetDashboardPreferences() {
  return updateDashboardPreferences(defaultDashboardPreferences());
}

export function resetDashboardCards() {
  return updateDashboardPreferences({ cards: defaultDashboardPreferences().cards });
}

export function useDashboardPreferences() {
  return useSyncExternalStore(subscribeToDashboardPreferences, getDashboardPreferences, getDashboardPreferences);
}