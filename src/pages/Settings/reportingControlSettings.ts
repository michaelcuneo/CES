export const reportingAreaNames = [
  "Appointments & Attendance",
  "No Show Report",
  "Welfare & Re-engagement",
  "Safety Report",
  "Communication & Feedback",
  "Client Journey Report"
] as const;

export type ReportingAreaName = (typeof reportingAreaNames)[number];

export interface ReportingControlSettings {
  defaultPeriod: "Day" | "Week" | "Month" | "3 Months" | "6 Months" | "Year";
  defaultSite: "My Site" | "All Available Sites" | "Goulburn" | "Yass" | "Wagga" | "Albury";
  defaultStaff: "Me" | "My Team" | "All Available Staff";
  rememberFilters: boolean;
  clientJourneyPeriod: "All Time" | "30 Days" | "3 Months" | "6 Months" | "Year";
  enabledReports: Record<ReportingAreaName, boolean>;
  reportOrder: ReportingAreaName[];
  displayMode: "Counts" | "Percentages" | "Counts & Percentages";
  showCharts: boolean;
  showTables: boolean;
  tableDensity: "Comfortable" | "Compact";
  rowsPerPage: "10" | "25" | "50" | "100";
  useStatusColours: boolean;
  emptyResults: "Show “No data”" | "Hide empty section";
  includeCurrentDay: boolean;
  includeIncompleteAppointments: "Exclude" | "Include";
  includeServiceCancellations: boolean;
  includeTestData: boolean;
  allowCsvExport: boolean;
  allowPrintReport: boolean;
  allowClientJourneyExport: boolean;
  includeOrganisationName: boolean;
  includeReportDateTime: boolean;
  includeAppliedFilters: boolean;
  includeGeneratedBy: boolean;
  showStarRatings: boolean;
  showAverageStarRating: boolean;
  showRatingDistribution: boolean;
  showFeedbackComments: boolean;
  showFullComments: boolean;
  feedbackDisplay: "Client Linked" | "De-identified";
  highlightLowRatings: boolean;
  lowRatingThreshold: "1 Star" | "2 Stars" | "3 Stars";
  defaultSort: "Newest First" | "Oldest First";
  clientJourneySort: "Newest First" | "Oldest First";
  refreshInterval: "Manual" | "Every 5 minutes" | "Every 10 minutes" | "Every 15 minutes";
  lockCompletedPeriods: boolean;
}

export function defaultReportingControlSettings(): ReportingControlSettings {
  return {
    defaultPeriod: "Month",
    defaultSite: "My Site",
    defaultStaff: "Me",
    rememberFilters: true,
    clientJourneyPeriod: "All Time",
    enabledReports: Object.fromEntries(reportingAreaNames.map((name) => [name, true])) as Record<ReportingAreaName, boolean>,
    reportOrder: [...reportingAreaNames],
    displayMode: "Counts & Percentages",
    showCharts: true,
    showTables: true,
    tableDensity: "Comfortable",
    rowsPerPage: "25",
    useStatusColours: true,
    emptyResults: "Show “No data”",
    includeCurrentDay: true,
    includeIncompleteAppointments: "Exclude",
    includeServiceCancellations: true,
    includeTestData: true,
    allowCsvExport: true,
    allowPrintReport: true,
    allowClientJourneyExport: true,
    includeOrganisationName: true,
    includeReportDateTime: true,
    includeAppliedFilters: true,
    includeGeneratedBy: true,
    showStarRatings: true,
    showAverageStarRating: true,
    showRatingDistribution: true,
    showFeedbackComments: true,
    showFullComments: false,
    feedbackDisplay: "Client Linked",
    highlightLowRatings: true,
    lowRatingThreshold: "2 Stars",
    defaultSort: "Newest First",
    clientJourneySort: "Newest First",
    refreshInterval: "Manual",
    lockCompletedPeriods: false
  };
}

export function isReportingControlSettings(value: unknown): value is ReportingControlSettings {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  const defaults = defaultReportingControlSettings();
  const stringKeys = Object.keys(defaults).filter((key) =>
    typeof defaults[key as keyof ReportingControlSettings] === "string"
  );
  const booleanKeys = Object.keys(defaults).filter((key) =>
    typeof defaults[key as keyof ReportingControlSettings] === "boolean"
  );
  const stringOptions: Record<string, readonly string[]> = {
    defaultPeriod: ["Day", "Week", "Month", "3 Months", "6 Months", "Year"],
    defaultSite: ["My Site", "All Available Sites", "Goulburn", "Yass", "Wagga", "Albury"],
    defaultStaff: ["Me", "My Team", "All Available Staff"],
    clientJourneyPeriod: ["All Time", "30 Days", "3 Months", "6 Months", "Year"],
    displayMode: ["Counts", "Percentages", "Counts & Percentages"],
    tableDensity: ["Comfortable", "Compact"],
    rowsPerPage: ["10", "25", "50", "100"],
    emptyResults: ["Show “No data”", "Hide empty section"],
    includeIncompleteAppointments: ["Exclude", "Include"],
    feedbackDisplay: ["Client Linked", "De-identified"],
    lowRatingThreshold: ["1 Star", "2 Stars", "3 Stars"],
    defaultSort: ["Newest First", "Oldest First"],
    clientJourneySort: ["Newest First", "Oldest First"],
    refreshInterval: ["Manual", "Every 5 minutes", "Every 10 minutes", "Every 15 minutes"]
  };
  const reportOrder = candidate.reportOrder;
  return stringKeys.every((key) => {
    const setting = candidate[key];
    return typeof setting === "string" && stringOptions[key]?.includes(setting) === true;
  }) &&
    booleanKeys.every((key) => typeof candidate[key] === "boolean") &&
    candidate.enabledReports !== null && typeof candidate.enabledReports === "object" &&
    reportingAreaNames.every((name) => typeof (candidate.enabledReports as Record<string, unknown>)[name] === "boolean") &&
    Array.isArray(reportOrder) &&
    reportOrder.length === reportingAreaNames.length &&
    reportingAreaNames.every((name) => reportOrder.includes(name));
}
