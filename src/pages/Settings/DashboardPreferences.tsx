import { useEffect, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import { clients } from "../../data/dummyData";
import { resetDashboardCards, resetDashboardPreferences, updateDashboardPreferences, useDashboardPreferences, type DashboardItem, type DashboardPreferenceTab, type DashboardPreferences } from "../../services/dashboard/dashboardPreferencesStore";
import BrandingProfile from "./BrandingProfile";
import { readAppointmentActionSettings,saveAppointmentActionSettings } from "../../services/dashboard/appointmentActionPreferences";

type PreferenceTab = DashboardPreferenceTab;
type OrderedItem = DashboardItem;
type DashboardPreferencesState = DashboardPreferences;

type ThemeDefinition = {
  id: string;
  name: string;
  description: string;
  colors: {
    pageBg: string;
    cardBg: string;
    textPrimary: string;
    textSecondary: string;
    primary: string;
    primaryHover: string;
    secondary: string;
    border: string;
    danger: string;
    warning: string;
    success: string;
    info: string;
  };
  headingFont: string;
  bodyFont: string;
  radius: string;
  cardStyle: string;
};

const themes: ThemeDefinition[] = [
  { id: "default", name: "Default", description: "Clean and familiar", colors: { pageBg: "#f5f7fa", cardBg: "#ffffff", textPrimary: "#1f2937", textSecondary: "#667789", primary: "#216892", primaryHover: "#1b587d", secondary: "#eef5f9", border: "#e0e6ed", danger: "#b4232d", warning: "#986500", success: "#257349", info: "#246b91" }, headingFont: "Inter, 'Segoe UI', system-ui, sans-serif", bodyFont: "Inter, 'Segoe UI', system-ui, sans-serif", radius: "14px", cardStyle: "bordered" },
  { id: "ocean", name: "Ocean", description: "Cool and clear", colors: { pageBg: "#edf6fb", cardBg: "#ffffff", textPrimary: "#203b4c", textSecondary: "#587285", primary: "#176d91", primaryHover: "#125b79", secondary: "#e2f1f7", border: "#d4e6ef", danger: "#a8323a", warning: "#8c6200", success: "#256d50", info: "#176d91" }, headingFont: "Inter, 'Segoe UI', system-ui, sans-serif", bodyFont: "Inter, 'Segoe UI', system-ui, sans-serif", radius: "12px", cardStyle: "bordered" },
  { id: "sage", name: "Sage", description: "Calm and supportive", colors: { pageBg: "#f0f6f0", cardBg: "#ffffff", textPrimary: "#2b4034", textSecondary: "#617568", primary: "#4f795c", primaryHover: "#41674d", secondary: "#e5f0e5", border: "#d9e7da", danger: "#a63b3b", warning: "#8b650e", success: "#34724b", info: "#3d6d75" }, headingFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", bodyFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", radius: "14px", cardStyle: "bordered" },
  { id: "lavender", name: "Lavender", description: "Gentle and polished", colors: { pageBg: "#f5f2fa", cardBg: "#ffffff", textPrimary: "#38354b", textSecondary: "#706b83", primary: "#705e9c", primaryHover: "#5e4d86", secondary: "#eee9f7", border: "#e3ddef", danger: "#a6384a", warning: "#89620b", success: "#347250", info: "#625690" }, headingFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", bodyFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", radius: "14px", cardStyle: "bordered" },
  { id: "teal", name: "Teal", description: "Structured and modern", colors: { pageBg: "#edf7f6", cardBg: "#ffffff", textPrimary: "#263e3d", textSecondary: "#5f7775", primary: "#146e68", primaryHover: "#105b56", secondary: "#e1f2ef", border: "#d4e8e5", danger: "#a8323a", warning: "#8c6200", success: "#24734e", info: "#197984" }, headingFont: "'Segoe UI', Inter, system-ui, sans-serif", bodyFont: "'Segoe UI', Inter, system-ui, sans-serif", radius: "10px", cardStyle: "bordered" },
  { id: "rose", name: "Rose", description: "Warm and approachable", colors: { pageBg: "#fbf2f3", cardBg: "#ffffff", textPrimary: "#49363c", textSecondary: "#806c71", primary: "#985767", primaryHover: "#804755", secondary: "#f5e9ec", border: "#eddde0", danger: "#a8323a", warning: "#8a6100", success: "#34714d", info: "#526e83" }, headingFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", bodyFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", radius: "14px", cardStyle: "bordered" },
  { id: "sand", name: "Sand", description: "Grounded and elegant", colors: { pageBg: "#f8f5ef", cardBg: "#fffefa", textPrimary: "#403a32", textSecondary: "#756d61", primary: "#886a42", primaryHover: "#715735", secondary: "#f1ebdf", border: "#e9e1d3", danger: "#a33a37", warning: "#88600b", success: "#3d704b", info: "#466b78" }, headingFont: "Georgia, 'Times New Roman', serif", bodyFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", radius: "10px", cardStyle: "bordered" },
  { id: "slate", name: "Slate", description: "Corporate and structured", colors: { pageBg: "#f1f4f7", cardBg: "#ffffff", textPrimary: "#2b3743", textSecondary: "#647484", primary: "#536d85", primaryHover: "#435a70", secondary: "#e8edf2", border: "#dce3e9", danger: "#a8323a", warning: "#8c6200", success: "#2f704c", info: "#456f91" }, headingFont: "Arial, Aptos, 'Segoe UI', sans-serif", bodyFont: "Arial, Aptos, 'Segoe UI', sans-serif", radius: "8px", cardStyle: "bordered" },
  { id: "forest", name: "Forest", description: "Grounded and calm", colors: { pageBg: "#eff5f1", cardBg: "#ffffff", textPrimary: "#293d32", textSecondary: "#63766a", primary: "#356c4e", primaryHover: "#2b593f", secondary: "#e3efe7", border: "#d8e6dc", danger: "#a8323a", warning: "#88600b", success: "#2e7048", info: "#416d79" }, headingFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", bodyFont: "Aptos, Inter, 'Segoe UI', system-ui, sans-serif", radius: "12px", cardStyle: "bordered" },
  { id: "sky", name: "Sky", description: "Light and airy", colors: { pageBg: "#f0f6fc", cardBg: "#ffffff", textPrimary: "#263b50", textSecondary: "#63798f", primary: "#3978ad", primaryHover: "#2e6696", secondary: "#e5f0fa", border: "#d9e6f1", danger: "#a8323a", warning: "#8b6200", success: "#2f714d", info: "#315f89" }, headingFont: "Inter, 'Segoe UI', system-ui, sans-serif", bodyFont: "Inter, 'Segoe UI', system-ui, sans-serif", radius: "14px", cardStyle: "bordered" }
];

export function applyDashboardAppearance(preferences: DashboardPreferences) {
  const root = document.documentElement;
  const selectedTheme = themes.find((theme) => theme.id === preferences.colourTheme) ?? themes[0];
  const { colors } = selectedTheme;
  const backgroundStrength = preferences.backgroundStyle === "Very Light" ? "30%" : preferences.backgroundStyle === "Stronger" ? "100%" : "65%";
  const overrideFonts: Record<string, string> = {
    Aptos: "Aptos, 'Segoe UI', sans-serif",
    "Segoe UI": "'Segoe UI', Arial, sans-serif",
    Inter: "Inter, 'Segoe UI', sans-serif",
    Arial: "Arial, sans-serif",
    Verdana: "Verdana, sans-serif",
    Georgia: "Georgia, 'Times New Roman', serif"
  };
  root.dataset.userTheme = selectedTheme.id;
  root.dataset.userTextSize = preferences.textSize.toLowerCase();
  root.dataset.userDensity = preferences.appearanceDensity.toLowerCase();
  root.dataset.userCornerStyle = preferences.cornerStyle.toLowerCase();
  root.dataset.userCardStyle = preferences.cardStyle.toLowerCase();
  root.dataset.userHighContrast = String(preferences.highContrast);
  root.dataset.userTextContrast = String(preferences.increaseTextContrast);
  root.dataset.userReduceColour = String(preferences.reduceDecorativeColour);
  root.style.setProperty("--page-bg", `color-mix(in srgb, ${colors.pageBg} ${backgroundStrength}, white)`);
  root.style.setProperty("--card-bg", colors.cardBg);
  root.style.setProperty("--text-primary", preferences.highContrast ? "#111827" : colors.textPrimary);
  root.style.setProperty("--text-secondary", preferences.increaseTextContrast ? "#4b5563" : colors.textSecondary);
  root.style.setProperty("--primary", colors.primary);
  root.style.setProperty("--primary-hover", colors.primaryHover);
  root.style.setProperty("--secondary", colors.secondary);
  root.style.setProperty("--border", preferences.highContrast ? "#667085" : colors.border);
  root.style.setProperty("--danger", colors.danger);
  root.style.setProperty("--warning", colors.warning);
  root.style.setProperty("--success", colors.success);
  root.style.setProperty("--info", colors.info);
  root.style.setProperty("--radius", preferences.cornerStyle === "Soft" ? "18px" : preferences.cornerStyle === "Square" ? "5px" : selectedTheme.radius);
  root.style.setProperty("--font-heading", preferences.fontOverride === "Theme Default" ? selectedTheme.headingFont : overrideFonts[preferences.fontOverride] ?? selectedTheme.headingFont);
  root.style.setProperty("--font-body", preferences.fontOverride === "Theme Default" || preferences.fontOverride === "Georgia" ? selectedTheme.bodyFont : overrideFonts[preferences.fontOverride] ?? selectedTheme.bodyFont);
  root.style.setProperty("--text-scale", preferences.textSize === "Small" ? "0.94" : preferences.textSize === "Large" ? "1.08" : "1");
  root.style.setProperty("--card-shadow", preferences.cardStyle === "Soft Shadow" ? "0 3px 12px rgba(27, 49, 68, .08)" : "none");
}

const contactPreviewClient = clients.find((client) => client.id === "C-1006");
const preferenceTabLabels: Record<PreferenceTab, string> = {
  "dashboard-tables": "Dashboard Tables",
  "default-view": "Default View",
  personalisation: "Personalisation",
  "branding-profile": "Branding & Profile"
};
const preferenceTabIds = Object.keys(preferenceTabLabels) as PreferenceTab[];

function PreferenceSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="welfare-setting-switch">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`people-access-switch ${checked ? "is-on" : ""}`} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  );
}

function PreferenceSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="welfare-setting-select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function PreferenceCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <article className="panel welfare-settings-card"><h3>{title}</h3>{children}</article>;
}

function ItemList({ items, onChange }: { items: OrderedItem[]; onChange: (items: OrderedItem[]) => void }) {
  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    onChange(reordered);
  }

  return (
    <div className="dashboard-preference-list">
      {items.map((item, index) => (
        <div className="dashboard-preference-row" key={item.id}>
          <div className="dashboard-preference-item">
            <strong>{item.label}</strong>
          </div>
          <PreferenceSwitch label={`Show ${item.label}`} checked={item.visible} onChange={(visible) => onChange(items.map((entry) => entry.id === item.id ? { ...entry, visible } : entry))} />
          <div className="dashboard-order-buttons">
            <button type="button" aria-label={`Move ${item.label} up`} disabled={index === 0} onClick={() => moveItem(index, -1)}>Move Up</button>
            <button type="button" aria-label={`Move ${item.label} down`} disabled={index === items.length - 1} onClick={() => moveItem(index, 1)}>Move Down</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPreferences({ onBack, active }: { onBack: () => void; active: boolean }) {
  const requestedTab = new URLSearchParams(window.location.search).get("tab");
  const requestedTabId = preferenceTabIds.find((tab) => tab === requestedTab || preferenceTabLabels[tab] === requestedTab);
  const [activeTab, setActiveTab] = useState<PreferenceTab>(requestedTabId ?? "dashboard-tables");
  const preferences = useDashboardPreferences();
  const [appointmentActions,setAppointmentActions] = useState(readAppointmentActionSettings);
  function changeAppointmentActions(next:ReturnType<typeof readAppointmentActionSettings>){setAppointmentActions(next);saveAppointmentActionSettings(next);}
  const [saved, setSaved] = useState(false);
  const [advancedAppearanceOpen, setAdvancedAppearanceOpen] = useState(false);
  const [draggedTab, setDraggedTab] = useState<PreferenceTab | null>(null);
  const [draggedCard, setDraggedCard] = useState<string | null>(null);
  const [cardDropTarget, setCardDropTarget] = useState<string | null>(null);

  const selectedTheme = themes.find((theme) => theme.id === preferences.colourTheme) ?? themes[0];

  useEffect(() => {
    applyDashboardAppearance(preferences);
  }, [preferences]);

  function update(changes: Partial<DashboardPreferencesState>) {
    updateDashboardPreferences(changes);
    setSaved(false);
  }

  function resetToDefault() {
    resetDashboardPreferences();
    setSaved(true);
  }

  function moveTab(sourceId: PreferenceTab, targetId: PreferenceTab) {
    const sourceIndex = preferences.settingsTabOrder.indexOf(sourceId);
    const targetIndex = preferences.settingsTabOrder.indexOf(targetId);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
    const settingsTabOrder = [...preferences.settingsTabOrder];
    [settingsTabOrder[sourceIndex], settingsTabOrder[targetIndex]] = [settingsTabOrder[targetIndex], settingsTabOrder[sourceIndex]];
    update({ settingsTabOrder });
    setActiveTab(targetId);
    setDraggedTab(null);
  }

  function moveCard(sourceId: string, targetId: string) {
    const sourceIndex = preferences.cards.findIndex((card) => card.id === sourceId);
    const targetIndex = preferences.cards.findIndex((card) => card.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
    const cards = [...preferences.cards];
    [cards[sourceIndex], cards[targetIndex]] = [cards[targetIndex], cards[sourceIndex]];
    update({ cards });
    setCardDropTarget(null);
  }

  function hideCard(cardId: string) {
    update({ cards: preferences.cards.map((card) => card.id === cardId ? { ...card, visible: false } : card) });
  }

  const previewShortNames: Record<string, string> = {
    "Pending Bookings": "Pending",
    "Confirmed Bookings": "Confirmed",
    "No Shows": "No Shows",
    Welfare: "Welfare"
  };
  const previewCounts: Record<string, number> = {
    "Pending Bookings": 2,
    "Confirmed Bookings": 3,
    "No Shows": 1,
    Welfare: 1
  };
  const livePreviewStyle = {
    backgroundColor: `color-mix(in srgb, ${selectedTheme.colors.pageBg} ${preferences.backgroundStyle === "Very Light" ? "30%" : preferences.backgroundStyle === "Stronger" ? "100%" : "65%"}, white)`,
    color: selectedTheme.colors.textPrimary,
    fontFamily: preferences.fontOverride === "Theme Default" || preferences.fontOverride === "Georgia" ? selectedTheme.bodyFont : preferences.fontOverride
  };

  return (
    <section className="welfare-settings-page dashboard-preferences-page" hidden={!active}>
      <PageHeader title="Dashboard Preferences" description="Appointments, Engagement and Follow-up — Overview" action={<button type="button" className="secondary-button" onClick={onBack}>Back to Settings</button>} />

      <div className="workflow-display-tabs dashboard-preference-tabs" role="tablist" aria-label="Dashboard preference sections">
        {preferences.settingsTabOrder.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            draggable
            aria-selected={activeTab === tab}
            aria-label={`${preferenceTabLabels[tab]} tab. Drag to reorder.`}
            className={`workflow-tab ${activeTab === tab ? "is-active" : ""} ${draggedTab === tab ? "is-dragging" : ""}`}
            onClick={() => setActiveTab(tab)}
            onDragStart={(event) => { setDraggedTab(tab); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", tab); }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); moveTab(event.dataTransfer.getData("text/plain") as PreferenceTab, tab); }}
            onDragEnd={() => setDraggedTab(null)}
          >{preferenceTabLabels[tab]}</button>
        ))}
      </div>

      {activeTab === "dashboard-tables" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Dashboard Tables</h2><p>Choose which activity lists appear on the Dashboard.</p></div>
          <PreferenceSwitch label="Show appointment Quick Actions on Dashboard" checked={preferences.showAppointmentActions} onChange={(showAppointmentActions) => update({showAppointmentActions})} />
          <p className="welfare-helper">Off: appointment details only. On: manage appointment actions directly on the Dashboard.</p>
          <article className="panel" style={{padding:16,marginBottom:16}}>
            <h3>Favourite appointment actions</h3>
            <p>Choose your favourite shortcuts and which actions appear on the Dashboard and Pending Bookings. Use arrows to change their order.</p>
            {appointmentActions.order.map((action,index)=><div key={action} style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",padding:"6px 0"}}>
              <span style={{minWidth:88}}>{action}</span>
              <label><input type="checkbox" checked={!appointmentActions.hidden.includes(action)} onChange={e=>changeAppointmentActions({...appointmentActions,hidden:e.target.checked?appointmentActions.hidden.filter(a=>a!==action):[...appointmentActions.hidden,action]})}/> Show</label>
              <label><input type="checkbox" checked={appointmentActions.favourites.includes(action)} onChange={e=>changeAppointmentActions({...appointmentActions,favourites:e.target.checked?[...appointmentActions.favourites,action]:appointmentActions.favourites.filter(a=>a!==action)})}/> Favourite</label>
              <button type="button" disabled={index===0} onClick={()=>{const order=[...appointmentActions.order];[order[index-1],order[index]]=[order[index],order[index-1]];changeAppointmentActions({...appointmentActions,order});}}>↑</button>
              <button type="button" disabled={index===appointmentActions.order.length-1} onClick={()=>{const order=[...appointmentActions.order];[order[index+1],order[index]]=[order[index],order[index+1]];changeAppointmentActions({...appointmentActions,order});}}>↓</button>
            </div>)}
          </article>
          <PreferenceCard title="Activity lists">
            <ItemList items={preferences.tables} onChange={(tables) => update({ tables })} />
            <PreferenceSelect label="Rows shown per Dashboard table" value={preferences.rowsPerTable} options={["3", "5", "10"]} onChange={(rowsPerTable) => update({ rowsPerTable })} />
            <PreferenceSelect label="Dashboard refresh" value={preferences.refresh} options={["Manual", "Every 5 minutes", "Every 10 minutes", "Every 15 minutes"]} onChange={(refresh) => update({ refresh })} />
            <PreferenceSelect label="Client Contact Display" value={preferences.clientContactDisplay} options={["Client Name Only", "Telephone Below Name", "Telephone Beside Name"]} onChange={(clientContactDisplay) => update({ clientContactDisplay: clientContactDisplay as DashboardPreferences["clientContactDisplay"] })} />
            <PreferenceSelect label="Client label before name" value={preferences.clientLabel} options={["Financial Counselling", "FC", "None"]} onChange={(clientLabel) => update({ clientLabel: clientLabel as DashboardPreferences["clientLabel"] })} />
            <p className="welfare-helper">The full label can help identify Financial Counselling appointments in a future Outlook calendar view.</p>
            <PreferenceSwitch label="Show Client Telephone Numbers on Dashboard" checked={preferences.showClientTelephoneNumbers} onChange={(showClientTelephoneNumbers) => update({ showClientTelephoneNumbers })} />
            <PreferenceSwitch label="Show client email on Dashboard" checked={preferences.showClientEmail} onChange={(showClientEmail) => update({ showClientEmail })} />
            <PreferenceSwitch label="Show additional client title on Dashboard" checked={preferences.showClientAdditionalTitle} onChange={(showClientAdditionalTitle) => update({ showClientAdditionalTitle })} />
            <p className="welfare-helper">Client contact visibility remains subject to future organisational access restrictions.</p>
          </PreferenceCard>
          <PreferenceCard title="Dashboard summary cards">
            <p className="welfare-helper">Restore the default card order and show all summary cards.</p>
            <button type="button" className="secondary-button" onClick={() => { resetDashboardCards(); setSaved(true); }}>Reset Summary Cards</button>
            <div className={`dashboard-preview-cards ${preferences.spacing === "Compact" ? "is-compact" : ""}`}>
              {preferences.cards.filter((card) => card.visible).map((card) => (
                <div
                  key={card.id}
                  className={`dashboard-preview-card dashboard-preferences-card-preview ${preferences.cardSize === "Compact" ? "is-compact" : ""} ${cardDropTarget === card.id ? "is-drop-target" : ""} ${draggedCard === card.id ? "is-dragging" : ""}`}
                  draggable
                  onDragStart={(event) => {
                    if ((event.target as HTMLElement).closest("button")) { event.preventDefault(); return; }
                    setDraggedCard(card.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", card.id);
                  }}
                  onDragOver={(event) => { event.preventDefault(); setCardDropTarget(card.id); }}
                  onDragLeave={() => setCardDropTarget((current) => current === card.id ? null : current)}
                  onDrop={(event) => { event.preventDefault(); moveCard(event.dataTransfer.getData("text/plain"), card.id); }}
                  onDragEnd={() => { setDraggedCard(null); setCardDropTarget(null); }}
                >
                  <button type="button" className="dashboard-preview-card-hide" aria-label={`Hide ${card.label}`} title={`Hide ${card.label}`} onClick={() => hideCard(card.id)}>×</button>
                  <span>{previewShortNames[card.label]}</span>
                  <strong>{preferences.showCounts ? previewCounts[card.label] : "—"}</strong>
                  {preferences.showDescriptions && card.description && <small>{card.description}</small>}
                </div>
              ))}
              {preferences.cards.every((card) => !card.visible) && <p className="welfare-helper">No summary cards are shown. Reset Summary Cards to restore them.</p>}
            </div>
          </PreferenceCard>
          <PreferenceCard title="Client row preview">
            <p className="welfare-helper">Preview uses the fictional Dashboard demo client and updates immediately with these display options.</p>
            {contactPreviewClient && <div className="dashboard-contact-preview">
              <div className={`dashboard-client-details ${preferences.clientContactDisplay === "Telephone Beside Name" ? "is-inline" : ""}`}>
                <div className="dashboard-client-identity">
                  {preferences.clientLabel !== "None" && <span className="dashboard-client-label">{preferences.clientLabel}</span>}
                  <span>{contactPreviewClient.name}</span>
                  {preferences.showClientAdditionalTitle && contactPreviewClient.additionalTitle && <small className="dashboard-client-title">{contactPreviewClient.additionalTitle}</small>}
                </div>
                {preferences.clientContactDisplay !== "Client Name Only" && <div className="dashboard-client-contact">
                  {preferences.showClientTelephoneNumbers && contactPreviewClient.mobile && <small>{contactPreviewClient.mobile}</small>}
                  {preferences.showClientEmail && contactPreviewClient.email && <small>{contactPreviewClient.email}</small>}
                </div>}
              </div>
            </div>}
          </PreferenceCard>
        </div>
      )}

      {activeTab === "default-view" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Default View</h2></div>
          <PreferenceCard title="Original Dashboard settings">
            <p className="welfare-helper">Reset restores the Dashboard to its original default settings and card layout.</p>
            <button type="button" className="secondary-button" onClick={resetToDefault}>Reset to Default</button>
          </PreferenceCard>
        </div>
      )}

      {activeTab === "personalisation" && (
        <div className="welfare-settings-stack" role="tabpanel">
          <div className="welfare-settings-intro"><h2>Personalisation</h2><p>Choose simple Dashboard display preferences.</p></div>
          <PreferenceCard title="Display">
            <div className="welfare-setting-grid">
              <PreferenceSelect label="Dashboard spacing" value={preferences.spacing} options={["Comfortable", "Compact"]} onChange={(spacing) => update({ spacing })} />
              <PreferenceSelect label="Summary card size" value={preferences.cardSize} options={["Standard", "Compact"]} onChange={(cardSize) => update({ cardSize })} />
            </div>
            <PreferenceSwitch label="Show card descriptions" checked={preferences.showDescriptions} onChange={(showDescriptions) => update({ showDescriptions })} />
            <PreferenceSwitch label="Use status colours" checked={preferences.statusColours} onChange={(statusColours) => update({ statusColours })} />
            <PreferenceSwitch label="Show numeric counts on Dashboard cards" checked={preferences.showCounts} onChange={(showCounts) => update({ showCounts })} />
            <PreferenceSwitch label="Show unread SMS count on Dashboard" checked={preferences.showUnreadSms} onChange={(showUnreadSms) => update({ showUnreadSms })} />
            <PreferenceSwitch label="Show Welfare alerts on Dashboard" checked={preferences.showWelfareAlerts} onChange={(showWelfareAlerts) => update({ showWelfareAlerts })} />
            <PreferenceSwitch label="Show Safety alerts on Dashboard" checked={preferences.showSafetyAlerts} onChange={(showSafetyAlerts) => update({ showSafetyAlerts })} />
            <p className="welfare-helper">Safety alerts show a simple count only, not detailed safety information.</p>
          </PreferenceCard>
          <div className="dashboard-theme-layout">
            <PreferenceCard title="Theme & Appearance">
              <p className="welfare-helper">Choose a complete visual style for the system.</p>
              <div className="dashboard-theme-gallery">
                {themes.map((theme) => (
                  <button
                    type="button"
                    key={theme.id}
                    className={`dashboard-theme-preview ${preferences.colourTheme === theme.id ? "is-selected" : ""}`}
                    aria-pressed={preferences.colourTheme === theme.id}
                    onClick={() => update({ colourTheme: theme.id })}
                    style={{
                      "--theme-page": theme.colors.pageBg,
                      "--theme-card": theme.colors.cardBg,
                      "--theme-primary": theme.colors.primary,
                      "--theme-secondary": theme.colors.secondary,
                      "--theme-heading": theme.colors.textPrimary,
                      "--theme-body-font": theme.bodyFont,
                      "--theme-heading-font": theme.headingFont,
                      "--theme-border": theme.colors.border,
                      "--theme-radius": theme.radius
                    } as React.CSSProperties}
                  >
                    <span className="dashboard-theme-preview-top"><strong>{theme.name}</strong>{preferences.colourTheme === theme.id && <b aria-label="Selected">✓</b>}</span>
                    <span className="dashboard-theme-mini">
                      <span className="dashboard-theme-mini-heading">Dashboard</span>
                      <span className="dashboard-theme-mini-card"><span>Pending Bookings</span><strong>4</strong></span>
                      <span className="dashboard-theme-mini-footer">
                        <span className="dashboard-theme-mini-button">View</span>
                        {[theme.colors.primary, theme.colors.secondary, theme.colors.info].map((color) => <i key={color} style={{ backgroundColor: color }} />)}
                      </span>
                    </span>
                    <span className="dashboard-theme-description">{theme.description}</span>
                    <span className="dashboard-theme-selected-label">{preferences.colourTheme === theme.id ? "Selected" : "Select theme"}</span>
                  </button>
                ))}
              </div>
            </PreferenceCard>
            <PreferenceCard title="Live Preview">
              <div className={`dashboard-live-preview ${preferences.cardStyle === "Soft Shadow" ? "has-shadow" : ""}`} style={livePreviewStyle}>
                <div className="dashboard-live-heading">Dashboard <span>Today</span></div>
                <div className="dashboard-live-summary"><span>Pending Bookings</span><strong>4</strong><small>Appointments requiring action</small></div>
                <div className="dashboard-live-status"><span>Pending</span><b>2 appointments need review</b></div>
                <div className="dashboard-live-buttons">
                  <button type="button" style={{ background: selectedTheme.colors.primary, borderColor: selectedTheme.colors.primary }}>Create Booking</button>
                  <button type="button" style={{ background: selectedTheme.colors.secondary, color: selectedTheme.colors.textPrimary, borderColor: selectedTheme.colors.border }}>View appointments</button>
                </div>
                <div className="dashboard-live-table"><b>Today’s Appointments</b><span>Ava Martin <i>10:30 AM</i><em>Confirmed</em></span></div>
                <small>Review upcoming client activity at a glance.</small>
              </div>
              <div className="dashboard-theme-swatches">
                {[selectedTheme.colors.primary, selectedTheme.colors.secondary, selectedTheme.colors.info, selectedTheme.colors.success].map((color) => <i key={color} style={{ backgroundColor: color }} />)}
                <span>{selectedTheme.name} · {selectedTheme.description}</span>
              </div>
            </PreferenceCard>
          </div>
          <PreferenceCard title="Advanced Appearance">
            <p className="welfare-helper">Fine-tune your selected theme.</p>
            <button type="button" className="secondary-button dashboard-advanced-toggle" aria-expanded={advancedAppearanceOpen} onClick={() => setAdvancedAppearanceOpen((open) => !open)}>
              {advancedAppearanceOpen ? "Hide advanced options" : "Show advanced options"}
            </button>
            {advancedAppearanceOpen && (
              <div className="dashboard-advanced-content">
                <div className="welfare-setting-grid">
                  <PreferenceSelect label="Font" value={preferences.fontOverride} options={["Theme Default", "Aptos", "Segoe UI", "Inter", "Arial", "Verdana", "Georgia"]} onChange={(fontOverride) => update({ fontOverride })} />
                  <PreferenceSelect label="Text Size" value={preferences.textSize} options={["Small", "Standard", "Large"]} onChange={(textSize) => update({ textSize })} />
                  <PreferenceSelect label="Density" value={preferences.appearanceDensity} options={["Comfortable", "Compact"]} onChange={(appearanceDensity) => update({ appearanceDensity })} />
                  <PreferenceSelect label="Corner Style" value={preferences.cornerStyle} options={["Soft", "Standard", "Square"]} onChange={(cornerStyle) => update({ cornerStyle })} />
                  <PreferenceSelect label="Card Style" value={preferences.cardStyle} options={["Flat", "Soft Shadow", "Bordered"]} onChange={(cardStyle) => update({ cardStyle })} />
                  <PreferenceSelect label="Background Style" value={preferences.backgroundStyle} options={["Very Light", "Soft", "Stronger"]} onChange={(backgroundStyle) => update({ backgroundStyle })} />
                </div>
                <div className="dashboard-accessibility">
                  <h4>Accessibility</h4>
                  <PreferenceSwitch label="High Contrast Mode" checked={preferences.highContrast} onChange={(highContrast) => update({ highContrast })} />
                  <PreferenceSwitch label="Increase Text Contrast" checked={preferences.increaseTextContrast} onChange={(increaseTextContrast) => update({ increaseTextContrast })} />
                  <PreferenceSwitch label="Reduce Decorative Colour" checked={preferences.reduceDecorativeColour} onChange={(reduceDecorativeColour) => update({ reduceDecorativeColour })} />
                </div>
              </div>
            )}
          </PreferenceCard>
        </div>
      )}

      {activeTab === "branding-profile" && <BrandingProfile active />}

      {activeTab !== "branding-profile" && (
        <div className="welfare-settings-actions">
          <span role="status" aria-live="polite">{saved ? "Preferences saved in this browser." : "Changes apply immediately and are saved in this browser."}</span>
          <button type="button" className="primary-button" onClick={() => { updateDashboardPreferences(preferences); setSaved(true); }}>Save Changes</button>
        </div>
      )}
    </section>
  );
}
