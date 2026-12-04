import { useState } from "react";
import {
  dashboardImagePresets,
  defaultDashboardBrandingImage,
  readDashboardBrandingImage,
  saveDashboardBrandingImage,
  type DashboardBrandingImage
} from "./dashboardBranding";
import AnimalDashboardArt from "./AnimalDashboardArt";

type BrandingTab = "Company Branding" | "Dashboard Image" | "User Profile";
type BrandingState = DashboardBrandingImage & {
  organisationName: string;
  showOrganisationName: boolean;
  showLogo: boolean;
  logoPosition: string;
  logoSize: string;
  logoFile: string;
  sampleLogo: boolean;
  profileFile: string;
  displayName: string;
  jobTitle: string;
  site: string;
  showProfilePicture: boolean;
  showDisplayName: boolean;
  showJobTitle: boolean;
  showSite: boolean;
  profileDisplay: string;
  profileShape: string;
};

function defaultBranding(): BrandingState {
  const dashboardImage = readDashboardBrandingImage();
  return {
    organisationName: "Financial Counselling Service",
    showOrganisationName: true,
    showLogo: true,
    logoPosition: "Top Right",
    logoSize: "Medium",
    logoFile: "",
    sampleLogo: false,
    ...dashboardImage,
    profileFile: "",
    displayName: "Ron Sharma",
    jobTitle: "Financial Counsellor",
    site: "Goulburn",
    showProfilePicture: true,
    showDisplayName: true,
    showJobTitle: true,
    showSite: true,
    profileDisplay: "Standard",
    profileShape: "Circle"
  };
}

function ProfileSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="welfare-setting-switch">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`people-access-switch ${checked ? "is-on" : ""}`} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  );
}

function ProfileSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="welfare-setting-select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function ProfileCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <article className="panel welfare-settings-card"><h3>{title}</h3>{children}</article>;
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase() ?? "").join("") || "CE";
}

function BrandLogo({ src, sample, name, size = "Medium" }: { src: string; sample: boolean; name: string; size?: string }) {
  const sizeClass = `is-${size.toLowerCase()}`;
  if (src) return <img className={`branding-logo ${sizeClass}`} src={src} alt={`${name} logo`} />;
  if (sample) return <span className={`branding-logo branding-logo-sample ${sizeClass}`} aria-label={`${name} sample logo`}><span aria-hidden="true">▦</span></span>;
  return <span className={`branding-logo branding-logo-fallback ${sizeClass}`} aria-label={`${name} logo placeholder`}>{initials(name)}</span>;
}

function ProfileAvatar({ photo, name, shape }: { photo: string; name: string; shape: string }) {
  const shapeClass = shape === "Rounded Square" ? "is-square" : "is-circle";
  return photo
    ? <img className={`branding-avatar ${shapeClass}`} src={photo} alt="" />
    : <span className={`branding-avatar branding-avatar-fallback ${shapeClass}`} aria-label={`${name} initials`}>{initials(name)}</span>;
}

function uploadUrl(file: File): string {
  return URL.createObjectURL(file);
}

export default function BrandingProfile({ active }: { active: boolean }) {
  const [activeTab, setActiveTab] = useState<BrandingTab>("Company Branding");
  const [settings, setSettings] = useState<BrandingState>(defaultBranding);
  const [savedSettings, setSavedSettings] = useState<BrandingState>(defaultBranding);
  const [saved, setSaved] = useState(false);
  const hasChanges = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  function update(change: Partial<BrandingState>) {
    setSettings((current) => {
      const next = { ...current, ...change };
      if (change.imagePosition) {
        next.x = 74;
        next.y = change.imagePosition === "Middle Right" ? 15 : 0;
      }
      if (change.imageSize) {
        next.width = change.imageSize === "Small" ? 130 : change.imageSize === "Wide" ? 250 : 180;
        next.height = change.imageSize === "Small" ? 150 : change.imageSize === "Wide" ? 265 : 205;
      }
      saveDashboardBrandingImage(next);
      return next;
    });
    setSaved(false);
  }

  function resetToDefault() {
    const defaults = { ...defaultBranding(), ...defaultDashboardBrandingImage };
    setSettings(defaults);
    setSavedSettings(defaults);
    saveDashboardBrandingImage(defaults);
    setSaved(true);
  }

  const selectedPreset = dashboardImagePresets.find((preset) => preset.id === settings.selectedImage) ?? dashboardImagePresets[dashboardImagePresets.length - 1];
  const selectedImageName = settings.selectedImage === "custom" ? "Custom Image" : selectedPreset.name;
  const logoVisible = settings.showLogo || settings.showOrganisationName;
  const profileVisible = settings.showProfilePicture || settings.showDisplayName || settings.showJobTitle || settings.showSite;
  const imageSource = settings.customImageFile || (selectedPreset.id === "none" ? "" : selectedPreset.background);

  function selectCustomImage(file: File | undefined) {
    if (!file) return;
    update({ customImageFile: uploadUrl(file), selectedImage: "custom", showDashboardImage: true });
  }

  return (
    <div className="welfare-settings-stack branding-profile-page" hidden={!active}>
      <div className="welfare-settings-intro"><h2>Branding &amp; Profile</h2><p>Customise organisation branding, Dashboard imagery and your profile display.</p></div>

      <div className="branding-profile-tabs" role="tablist" aria-label="Branding and profile sections">
        {(["Company Branding", "Dashboard Image", "User Profile"] as BrandingTab[]).map((tab) => (
          <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`workflow-tab ${activeTab === tab ? "is-active" : ""}`} onClick={() => setActiveTab(tab)}>{tab}</button>
        ))}
      </div>

      {activeTab === "Company Branding" && (
        <div className="branding-profile-grid" role="tabpanel">
          <ProfileCard title="Company Branding">
            <p className="welfare-helper">Add your organisation name and logo.</p>
            <label className="welfare-setting-select">
              <span>Organisation Name</span>
              <input maxLength={60} value={settings.organisationName} onChange={(event) => update({ organisationName: event.target.value })} />
            </label>
            <ProfileSwitch label="Show organisation name on Dashboard" checked={settings.showOrganisationName} onChange={(showOrganisationName) => update({ showOrganisationName })} />
            <div className="branding-upload-row">
              <label className="secondary-button branding-file-button">Upload Logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) update({ logoFile: uploadUrl(file), sampleLogo: false }); }} /></label>
              <button type="button" className="secondary-button" onClick={() => update({ logoFile: "", sampleLogo: true })}>Use Sample Logo</button>
            </div>
            <p className="welfare-helper">PNG, JPG or WEBP. Files are previewed locally and are not uploaded.</p>
            <ProfileSwitch label="Show logo on Dashboard" checked={settings.showLogo} onChange={(showLogo) => update({ showLogo })} />
            <div className="welfare-setting-grid">
              <ProfileSelect label="Logo position" value={settings.logoPosition} options={["Top Left", "Top Right", "Header Area"]} onChange={(logoPosition) => update({ logoPosition })} />
              <ProfileSelect label="Logo size" value={settings.logoSize} options={["Small", "Medium", "Large"]} onChange={(logoSize) => update({ logoSize })} />
            </div>
          </ProfileCard>
          <ProfileCard title="Company Branding Preview">
            <div className={`branding-company-preview position-${settings.logoPosition.toLowerCase().replaceAll(" ", "-")}`}>
              {settings.showLogo && <BrandLogo src={settings.logoFile} sample={settings.sampleLogo} name={settings.organisationName} size={settings.logoSize} />}
              {settings.showOrganisationName && <strong>{settings.organisationName || "Organisation Name"}</strong>}
              {!logoVisible && <span className="welfare-helper">Branding is hidden on the Dashboard.</span>}
            </div>
          </ProfileCard>
        </div>
      )}

      {activeTab === "Dashboard Image" && (
        <div className="branding-profile-grid" role="tabpanel">
          <ProfileCard title="Dashboard Image">
            <p className="welfare-helper">Choose one image to personalise the Dashboard.</p>
            <div className="branding-image-library">
              {dashboardImagePresets.map((preset) => (
                <button type="button" key={preset.id} className={`branding-image-option ${settings.selectedImage === preset.id ? "is-selected" : ""}`} aria-pressed={settings.selectedImage === preset.id} onClick={() => update({ selectedImage: preset.id, customImageFile: "", showDashboardImage: preset.id !== "none", x: 74, y: 0 })}>
                  <span className={`branding-image-thumbnail ${preset.id === "none" ? "is-none" : ""}`}>
                    {preset.animal ? <AnimalDashboardArt animal={preset.animal} /> : <i>No Image</i>}
                  </span>
                  <strong>{preset.name}</strong>
                  {settings.selectedImage === preset.id && <span className="branding-selected-badge">✓ Selected</span>}
                </button>
              ))}
              {settings.selectedImage === "custom" && settings.customImageFile && (
                <div className="branding-image-option is-selected">
                  <img className="branding-image-thumbnail" src={settings.customImageFile} alt="Custom Dashboard image preview" />
                  <strong>Custom Image</strong><span className="branding-selected-badge">✓ Selected</span>
                </div>
              )}
            </div>
            <label className="secondary-button branding-file-button branding-custom-upload">Upload Custom Image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => selectCustomImage(event.target.files?.[0])} /></label>
            <p className="welfare-helper">One image is selected at a time. It appears on the Dashboard; drag it to move and use its corner handle to resize.</p>
            <ProfileSwitch label="Show Dashboard image" checked={settings.showDashboardImage} onChange={(showDashboardImage) => update({ showDashboardImage })} />
            <div className="welfare-setting-grid">
              <ProfileSelect label="Image position" value={settings.imagePosition} options={["Upper Right", "Middle Right"]} onChange={(imagePosition) => update({ imagePosition })} />
              <ProfileSelect label="Image size" value={settings.imageSize} options={["Small", "Medium", "Wide"]} onChange={(imageSize) => update({ imageSize })} />
              <ProfileSelect label="Image style" value={settings.imageStyle} options={["Rounded Card", "Soft Banner", "Borderless"]} onChange={(imageStyle) => update({ imageStyle })} />
              <ProfileSelect label="Image emphasis" value={settings.imageEmphasis} options={["Subtle", "Standard"]} onChange={(imageEmphasis) => update({ imageEmphasis })} />
              <ProfileSelect label="One-click action" value={settings.imageAction} options={["No action", "Bookings", "Welfare", "Reporting"]} onChange={(imageAction) => update({ imageAction })} />
            </div>
          </ProfileCard>
          <ProfileCard title="Dashboard Image Preview">
            <div className="branding-dashboard-image-preview">
              <div className="branding-preview-dashboard-heading"><strong>Dashboard</strong><span>Today · Goulburn</span></div>
              <div className={`branding-dashboard-image-layout position-${settings.imagePosition.toLowerCase().replaceAll(" ", "-")}`}>
                {settings.showDashboardImage && imageSource ? (
                  <div className={`branding-mock-image image-${settings.imageSize.toLowerCase()} style-${settings.imageStyle.toLowerCase().replaceAll(" ", "-")} emphasis-${settings.imageEmphasis.toLowerCase()}`} style={settings.customImageFile ? { backgroundImage: `url(${settings.customImageFile})` } : undefined} aria-label={`${selectedImageName} preview at ${settings.imagePosition}`}>
                    {!settings.customImageFile && selectedPreset.animal && <AnimalDashboardArt animal={selectedPreset.animal} />}
                  </div>
                ) : <span className="branding-image-hidden">Dashboard image is hidden</span>}
                <div className="branding-mock-summary">
                  <div><span>Pending</span><strong>2</strong></div>
                  <div><span>Confirmed</span><strong>3</strong></div>
                  <div><span>No Shows</span><strong>1</strong></div>
                  <div><span>Welfare</span><strong>1</strong></div>
                </div>
              </div>
              <small>{selectedImageName} · {settings.imagePosition} · {settings.imageSize} · {settings.imageStyle}</small>
            </div>
          </ProfileCard>
        </div>
      )}

      {activeTab === "User Profile" && (
        <div className="branding-profile-grid" role="tabpanel">
          <ProfileCard title="User Profile">
            <p className="welfare-helper">Choose how your profile appears in the system.</p>
            <div className="branding-upload-row">
              <label className="secondary-button branding-file-button">Upload Photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) update({ profileFile: uploadUrl(file) }); }} /></label>
              <button type="button" className="secondary-button" onClick={() => update({ profileFile: "" })}>Use Initials</button>
            </div>
            <p className="welfare-helper">PNG, JPG or WEBP. The photo is previewed locally and is not uploaded.</p>
            <label className="welfare-setting-select"><span>Display Name</span><input maxLength={60} value={settings.displayName} onChange={(event) => update({ displayName: event.target.value })} /></label>
            <label className="welfare-setting-select"><span>Job Title</span><input maxLength={60} value={settings.jobTitle} onChange={(event) => update({ jobTitle: event.target.value })} /></label>
            <ProfileSelect label="Site" value={settings.site} options={["Goulburn", "Yass", "Wagga", "Albury"]} onChange={(site) => update({ site })} />
            <ProfileSwitch label="Show profile picture beside username" checked={settings.showProfilePicture} onChange={(showProfilePicture) => update({ showProfilePicture })} />
            <ProfileSwitch label="Show display name" checked={settings.showDisplayName} onChange={(showDisplayName) => update({ showDisplayName })} />
            <ProfileSwitch label="Show job title" checked={settings.showJobTitle} onChange={(showJobTitle) => update({ showJobTitle })} />
            <ProfileSwitch label="Show site" checked={settings.showSite} onChange={(showSite) => update({ showSite })} />
            <div className="welfare-setting-grid">
              <ProfileSelect label="Profile display" value={settings.profileDisplay} options={["Compact", "Standard"]} onChange={(profileDisplay) => update({ profileDisplay })} />
              <ProfileSelect label="Profile image shape" value={settings.profileShape} options={["Circle", "Rounded Square"]} onChange={(profileShape) => update({ profileShape })} />
            </div>
          </ProfileCard>
          <ProfileCard title="Profile Preview">
            <div className={`branding-profile-preview ${settings.profileDisplay === "Compact" ? "is-compact" : ""}`}>
              {settings.showProfilePicture && <ProfileAvatar photo={settings.profileFile} name={settings.displayName} shape={settings.profileShape} />}
              <div>
                {settings.showDisplayName && <strong>{settings.displayName || "Display Name"}</strong>}
                {settings.profileDisplay === "Standard" && settings.showJobTitle && <span>{settings.jobTitle}</span>}
                {settings.profileDisplay === "Standard" && settings.showSite && <span>{settings.site}</span>}
              </div>
            </div>
          </ProfileCard>
        </div>
      )}

      <ProfileCard title="Dashboard Header Preview">
        <div className="branding-header-preview">
          <div className="branding-header-identity">
            {settings.showLogo && <BrandLogo src={settings.logoFile} sample={settings.sampleLogo} name={settings.organisationName} size={settings.logoSize} />}
            {settings.showOrganisationName && <strong>{settings.organisationName || "Organisation Name"}</strong>}
          </div>
          {settings.showDashboardImage && imageSource && (
            <div className={`branding-header-image image-${settings.imageSize.toLowerCase()} style-${settings.imageStyle.toLowerCase().replaceAll(" ", "-")}`} style={settings.customImageFile ? { backgroundImage: `url(${settings.customImageFile})` } : { background: selectedPreset.background }} aria-label={`${selectedImageName} Dashboard image`} />
          )}
          {profileVisible && (
            <div className="branding-header-user">
              {settings.showProfilePicture && <ProfileAvatar photo={settings.profileFile} name={settings.displayName} shape={settings.profileShape} />}
              <div>{settings.showDisplayName && <strong>{settings.displayName}</strong>}{settings.showJobTitle && <span>{settings.jobTitle}</span>}{settings.showSite && <span>{settings.site}</span>}</div>
            </div>
          )}
        </div>
      </ProfileCard>
      <p className="welfare-helper">Organisation branding may be restricted to authorised users in production.</p>
      <div className="welfare-settings-actions">
        <span role="status" aria-live="polite">{saved ? "Changes saved in this prototype." : hasChanges ? "Unsaved changes." : ""}</span>
        <button type="button" className="secondary-button" onClick={resetToDefault}>Reset to Default</button>
        <button type="button" className="primary-button" onClick={() => { setSavedSettings(settings); setSaved(true); }}>Save Changes</button>
      </div>
    </div>
  );
}
