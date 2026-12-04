import { useEffect, useState, type ReactNode } from "react";
import PageHeader from "../../components/ui/PageHeader";
import {
  defaultReportingControlSettings,
  isReportingControlSettings,
  reportingAreaNames,
  type ReportingAreaName,
  type ReportingControlSettings
} from "./reportingControlSettings";
import "./ReportingControls.css";

const storageKey = "client-engagement-reporting-controls";

type TabName = "Defaults" | "Report Availability" | "Data Display" | "Export & Print" | "Feedback" | "Advanced";
const tabs: TabName[] = ["Defaults", "Report Availability", "Data Display", "Export & Print", "Feedback", "Advanced"];
const recommendedReports: ReportingAreaName[] = [
  "Appointments & Attendance",
  "No Show Report"
];

function SelectSetting<T extends string>({
  label,
  value,
  options,
  onChange,
  helper
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  helper?: string;
}) {
  return (
    <label className="report-controls-setting">
      <span>{label}</span>
      <select value={value} onChange={(event) => {
        const selected = options.find((option) => option === event.target.value);
        if (selected !== undefined) onChange(selected);
      }}>
        {options.map((option) => <option key={String(option)} value={String(option)}>{String(option)}</option>)}
      </select>
      {helper && <small>{helper}</small>}
    </label>
  );
}

function SwitchSetting({
  label,
  checked,
  onChange,
  helper
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  helper?: string;
}) {
  return (
    <div className="report-controls-switch-row">
      <span className="report-controls-switch-copy">
        <strong>{label}</strong>
        {helper && <small>{helper}</small>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`people-access-switch ${checked ? "is-on" : ""}`}
        onClick={() => onChange(!checked)}
      ><span /></button>
    </div>
  );
}

function SettingsCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <article className="panel report-controls-card">
      <div className="report-controls-card-heading">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {children}
    </article>
  );
}

function SettingsGrid({ children }: { children: ReactNode }) {
  return <div className="report-controls-grid">{children}</div>;
}

export default function ReportingControls({
  onBack,
  onPeopleAccess
}: {
  onBack: () => void;
  onPeopleAccess: () => void;
}) {
  const [settings, setSettings] = useState(defaultReportingControlSettings);
  const [savedSettings, setSavedSettings] = useState(defaultReportingControlSettings);
  const [activeTab, setActiveTab] = useState<TabName>("Defaults");
  const [notice, setNotice] = useState("");
  const [loadAttempted, setLoadAttempted] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (!isReportingControlSettings(parsed)) {
          throw new Error("Saved Reporting Controls are invalid. Reset them to restore defaults.");
        }
        setSettings(parsed);
        setSavedSettings(parsed);
      }
      setLoadAttempted(true);
    } catch (error) {
      console.error("Unable to load Reporting Controls.", error);
      setNotice(error instanceof Error ? error.message : "Unable to load Reporting Controls.");
      setLoadAttempted(true);
    }
  }, []);

  const hasChanges = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  function update<K extends keyof ReportingControlSettings>(key: K, value: ReportingControlSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
    setNotice("");
  }

  function saveChanges() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(settings));
      setSavedSettings(settings);
      setNotice("Changes saved in this prototype.");
    } catch (error) {
      console.error("Unable to save Reporting Controls.", error);
      setNotice(error instanceof Error ? error.message : "Unable to save Reporting Controls.");
    }
  }

  function resetToDefault() {
    const defaults = defaultReportingControlSettings();
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(defaults));
      setSettings(defaults);
      setSavedSettings(defaults);
      setNotice("Reporting Controls restored to default settings.");
    } catch (error) {
      console.error("Unable to reset Reporting Controls.", error);
      setNotice(error instanceof Error ? error.message : "Unable to reset Reporting Controls.");
    }
  }

  function moveReport(name: ReportingAreaName, direction: -1 | 1) {
    const currentIndex = settings.reportOrder.indexOf(name);
    const destination = currentIndex + direction;
    if (destination < 0 || destination >= settings.reportOrder.length) return;
    const order = [...settings.reportOrder];
    [order[currentIndex], order[destination]] = [order[destination], order[currentIndex]];
    update("reportOrder", order);
  }

  function renderDefaults() {
    return (
      <div className="report-controls-section">
        <SettingsCard title="Defaults" description="Choose how Reporting opens by default.">
          <SettingsGrid>
            <SelectSetting label="Default reporting period" value={settings.defaultPeriod}
              options={["Day", "Week", "Month", "3 Months", "6 Months", "Year"]} onChange={(value) => update("defaultPeriod", value)} />
            <SelectSetting label="Default site filter" value={settings.defaultSite}
              options={["My Site", "All Available Sites", "Goulburn", "Yass", "Wagga", "Albury"]} onChange={(value) => update("defaultSite", value)}
              helper="Only sites the user can access will be available in production." />
            <SelectSetting label="Default staff filter" value={settings.defaultStaff}
              options={["Me", "My Team", "All Available Staff"]} onChange={(value) => update("defaultStaff", value)}
              helper="This does not grant access to other staff. People & Access controls permissions." />
            <SelectSetting label="Default Client Journey period" value={settings.clientJourneyPeriod}
              options={["All Time", "30 Days", "3 Months", "6 Months", "Year"]} onChange={(value) => update("clientJourneyPeriod", value)}
              helper="Client Journey defaults independently from aggregate reports." />
          </SettingsGrid>
          <SwitchSetting label="Remember last Reporting filters" checked={settings.rememberFilters}
            onChange={(value) => update("rememberFilters", value)} helper="Reopen reports using the filters you last used." />
        </SettingsCard>
      </div>
    );
  }

  function renderAvailability() {
    return (
      <div className="report-controls-section">
        <SettingsCard title="Report Availability" description="Choose which report areas are available in the system. This is not a user permission setting.">
          <div className="report-controls-report-list">
            {settings.reportOrder.map((name, index) => (
              <div className="report-controls-report-row" key={name}>
                <div className="report-controls-report-name">
                  <strong>{name}</strong>
                  {recommendedReports.includes(name) && <span>Recommended</span>}
                </div>
                <SwitchSetting label={`${name} enabled`} checked={settings.enabledReports[name]}
                  onChange={(enabled) => update("enabledReports", { ...settings.enabledReports, [name]: enabled })} />
                <div className="report-controls-order-actions">
                  <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => moveReport(name, -1)}>Move Up</button>
                  <button type="button" aria-label={`Move ${name} down`} disabled={index === settings.reportOrder.length - 1} onClick={() => moveReport(name, 1)}>Move Down</button>
                </div>
              </div>
            ))}
          </div>
          <p className="report-controls-helper">Availability applies system-wide. Individual access to Reporting and specific reports is managed under People & Access.</p>
        </SettingsCard>
      </div>
    );
  }

  function renderDataDisplay() {
    return (
      <div className="report-controls-section">
        <SettingsCard title="Data Display" description="Choose how report information is presented.">
          <SettingsGrid>
            <SelectSetting label="Summary display" value={settings.displayMode}
              options={["Counts", "Percentages", "Counts & Percentages"]} onChange={(value) => update("displayMode", value)} />
            <SelectSetting label="Report table spacing" value={settings.tableDensity}
              options={["Comfortable", "Compact"]} onChange={(value) => update("tableDensity", value)} />
            <SelectSetting label="Rows per report table" value={settings.rowsPerPage}
              options={["10", "25", "50", "100"]} onChange={(value) => update("rowsPerPage", value)}
              helper="Stored for future compatibility; does not enable pagination." />
            <SelectSetting label="When a report has no data" value={settings.emptyResults}
              options={["Show “No data”", "Hide empty section"]} onChange={(value) => update("emptyResults", value)} />
          </SettingsGrid>
          <div className="report-controls-switch-grid">
            <SwitchSetting label="Show charts in reports" checked={settings.showCharts} onChange={(value) => update("showCharts", value)} />
            <SwitchSetting label="Show data tables" checked={settings.showTables} onChange={(value) => update("showTables", value)} />
            <SwitchSetting label="Use status colours" checked={settings.useStatusColours} onChange={(value) => update("useStatusColours", value)}
              helper="Status colours keep their established meaning." />
          </div>
        </SettingsCard>
        <SettingsCard title="Data Inclusion" description="Choose which activity is included in report totals.">
          <div className="report-controls-switch-grid">
            <SwitchSetting label="Include current day data" checked={settings.includeCurrentDay} onChange={(value) => update("includeCurrentDay", value)}
              helper="Include activity recorded today in reporting totals." />
            <SwitchSetting label="Include service cancellations" checked={settings.includeServiceCancellations} onChange={(value) => update("includeServiceCancellations", value)} />
            <SwitchSetting label="Include test / demo data" checked={settings.includeTestData} onChange={(value) => update("includeTestData", value)}
              helper="Prototype only. Production systems should exclude test records." />
          </div>
          <SelectSetting label="Include incomplete appointments" value={settings.includeIncompleteAppointments}
            options={["Exclude", "Include"]} onChange={(value) => update("includeIncompleteAppointments", value)}
            helper="Pending or otherwise unresolved appointments are temporary workflow states, not final outcomes." />
        </SettingsCard>
      </div>
    );
  }

  function renderExport() {
    return (
      <div className="report-controls-section">
        <SettingsCard title="Export & Print" description="Choose which report output options are available.">
          <div className="report-controls-switch-grid">
            <SwitchSetting label="Allow CSV export" checked={settings.allowCsvExport} onChange={(value) => update("allowCsvExport", value)} />
            <SwitchSetting label="Allow Print Report" checked={settings.allowPrintReport} onChange={(value) => update("allowPrintReport", value)} />
            <SwitchSetting label="Allow Client Journey export" checked={settings.allowClientJourneyExport} onChange={(value) => update("allowClientJourneyExport", value)} />
          </div>
          <h4 className="report-controls-subheading">Export content</h4>
          <div className="report-controls-switch-grid">
            <SwitchSetting label="Include organisation name on exports" checked={settings.includeOrganisationName} onChange={(value) => update("includeOrganisationName", value)} />
            <SwitchSetting label="Include report date / time" checked={settings.includeReportDateTime} onChange={(value) => update("includeReportDateTime", value)} />
            <SwitchSetting label="Include applied filters" checked={settings.includeAppliedFilters} onChange={(value) => update("includeAppliedFilters", value)} />
            <SwitchSetting label="Include staff name who generated report" checked={settings.includeGeneratedBy} onChange={(value) => update("includeGeneratedBy", value)} />
          </div>
        </SettingsCard>
        <article className="report-controls-info">
          <span className="report-controls-info-icon" aria-hidden="true">i</span>
          <div><strong>Sensitive Reports</strong><p>Safety and Client Journey export access is controlled through People & Access. Permissions are not duplicated here.</p></div>
          <button type="button" className="secondary-button" onClick={onPeopleAccess}>Go to People & Access</button>
        </article>
      </div>
    );
  }

  function renderFeedback() {
    return (
      <div className="report-controls-section">
        <SettingsCard title="Feedback Reporting" description="Choose how client feedback appears in reports.">
          <h4 className="report-controls-subheading">Star ratings</h4>
          <div className="report-controls-switch-grid">
            <SwitchSetting label="Show star ratings" checked={settings.showStarRatings} onChange={(value) => update("showStarRatings", value)} />
            <SwitchSetting label="Show average star rating" checked={settings.showAverageStarRating} onChange={(value) => update("showAverageStarRating", value)} />
            <SwitchSetting label="Show 1–5 star distribution" checked={settings.showRatingDistribution} onChange={(value) => update("showRatingDistribution", value)} />
          </div>
          <h4 className="report-controls-subheading">Feedback comments</h4>
          <div className="report-controls-switch-grid">
            <SwitchSetting label="Show feedback comments in reports" checked={settings.showFeedbackComments} onChange={(value) => update("showFeedbackComments", value)} />
            <SwitchSetting label="Show full comments in table" checked={settings.showFullComments} onChange={(value) => update("showFullComments", value)}
              helper="Off keeps the table concise; long comments should be truncated." />
          </div>
          <SettingsGrid>
            <SelectSetting label="Feedback display" value={settings.feedbackDisplay}
              options={["Client Linked", "De-identified"]} onChange={(value) => update("feedbackDisplay", value)}
              helper="De-identified reporting uses a generic reference instead of the client name." />
          </SettingsGrid>
          <h4 className="report-controls-subheading">Low rating flag</h4>
          <SwitchSetting label="Highlight low ratings" checked={settings.highlightLowRatings} onChange={(value) => update("highlightLowRatings", value)} />
          {settings.highlightLowRatings && (
            <SelectSetting label="Low rating threshold" value={settings.lowRatingThreshold}
              options={["1 Star", "2 Stars", "3 Stars"]} onChange={(value) => update("lowRatingThreshold", value)} />
          )}
          <p className="report-controls-helper">This display preference does not create an automatic complaint workflow.</p>
        </SettingsCard>
      </div>
    );
  }

  function renderAdvanced() {
    return (
      <div className="report-controls-section">
        <SettingsCard title="Advanced" description="Additional reporting behaviour.">
          <SettingsGrid>
            <SelectSetting label="Default report sort" value={settings.defaultSort}
              options={["Newest First", "Oldest First"]} onChange={(value) => update("defaultSort", value)} />
            <SelectSetting label="Default Client Journey order" value={settings.clientJourneySort}
              options={["Newest First", "Oldest First"]} onChange={(value) => update("clientJourneySort", value)} />
            <SelectSetting label="Report refresh" value={settings.refreshInterval}
              options={["Manual", "Every 5 minutes", "Every 10 minutes", "Every 15 minutes"]} onChange={(value) => update("refreshInterval", value)}
              helper="Prototype configuration only; automatic polling is not enabled." />
          </SettingsGrid>
          <SwitchSetting label="Lock completed reporting periods" checked={settings.lockCompletedPeriods}
            onChange={(value) => update("lockCompletedPeriods", value)}
            helper="Future option for organisations that need finalised reporting periods." />
        </SettingsCard>
        <article className="report-controls-info">
          <span className="report-controls-info-icon" aria-hidden="true">i</span>
          <div><strong>Reporting Permissions</strong><p>User access to Reporting, exports, Safety reports and Client Journey reports is managed under People & Access.</p></div>
          <button type="button" className="secondary-button" onClick={onPeopleAccess}>Go to People & Access</button>
        </article>
      </div>
    );
  }

  const tabContent: Record<TabName, () => ReactNode> = {
    Defaults: renderDefaults,
    "Report Availability": renderAvailability,
    "Data Display": renderDataDisplay,
    "Export & Print": renderExport,
    Feedback: renderFeedback,
    Advanced: renderAdvanced
  };

  return (
    <section className="report-controls-page">
      <PageHeader
        title="Reporting Controls"
        description="Choose how reports are displayed, filtered and exported."
        action={<button type="button" className="secondary-button" onClick={onBack}>Back to Settings</button>}
      />
      <div className="report-controls-tabs" role="tablist" aria-label="Reporting Controls sections">
        {tabs.map((tab) => (
          <button key={tab} type="button" role="tab" aria-selected={activeTab === tab}
            aria-controls="report-controls-tab-panel" className={activeTab === tab ? "is-active" : ""}
            onClick={() => setActiveTab(tab)}>{tab}</button>
        ))}
      </div>
      <div id="report-controls-tab-panel" role="tabpanel" aria-label={activeTab}>
        {tabContent[activeTab]()}
      </div>
      <div className="welfare-settings-actions report-controls-actions">
        <span role="status" aria-live="polite">{notice || (hasChanges ? "Unsaved changes." : loadAttempted ? "Changes saved in this prototype." : "Loading saved settings…")}</span>
        <button type="button" className="secondary-button" onClick={resetToDefault}>Reset to Default</button>
        <button type="button" className="primary-button" disabled={!hasChanges} onClick={saveChanges}>Save Changes</button>
      </div>
    </section>
  );
}
