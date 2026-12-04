import { useState, type FormEvent } from "react";
import "./DashboardFinancialLinks.css";

type QuickLink = { id: string; label: string; url: string };
const storageKey = "ces-dashboard-financial-links-v1";
const limit = 10;
const defaults: QuickLink[] = [
  { id: "cds", label: "CDS", url: "https://anglicarensw.communityds.com.au/" },
  { id: "toolkit", label: "FCA Toolkit", url: "https://toolkit.org.au/" },
  { id: "fcan", label: "FCAN", url: "https://members.fcan.org.au/" },
  { id: "authority", label: "FC Authority", url: "https://forms.annature.com.au/f/f0ee2344-0a2f-442c-a0cd-21ec27e2e204" },
  // A saved Okta SAMLRequest URL is session-specific, so use a stable official entry point.
  { id: "wdo", label: "WDO", url: "https://www.revenue.nsw.gov.au/help-centre/online-services" }
];
function validUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.href;
  } catch { return null; }
}
function readLinks(): QuickLink[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    if (!Array.isArray(saved)) return defaults;
    return saved.filter((link): link is QuickLink =>
      !!link && typeof link === "object" && typeof link.id === "string" &&
      typeof link.label === "string" && !!link.label.trim() &&
      typeof link.url === "string" && !!validUrl(link.url)
    ).slice(0, limit);
  } catch { return defaults; }
}

export default function DashboardFinancialLinks() {
  const [links, setLinks] = useState<QuickLink[]>(readLinks);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  function persist(next: QuickLink[]) {
    setLinks(next);
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { setError("Links were updated for this session, but this browser could not save them."); }
  }
  function resetForm() { setName(""); setUrl(""); setError(""); setEditId(null); }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = name.trim();
    const href = validUrl(url);
    if (!label || !href) { setError("Enter a link name and a valid http:// or https:// address."); return; }
    if (label.length > 50) { setError("Keep the link name under 50 characters."); return; }
    if (!editId && links.length >= limit) { setError("Maximum 10 links. Remove one before adding another."); return; }
    if (links.some(link => link.id !== editId && link.label.toLowerCase() === label.toLowerCase())) {
      setError("A link with this name already exists."); return;
    }
    const next = editId
      ? links.map(link => link.id === editId ? { ...link, label, url: href } : link)
      : [...links, { id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, label, url: href }];
    persist(next);
    resetForm();
    setEditing(false);
  }
  function startEdit(link: QuickLink) {
    setName(link.label); setUrl(link.url); setEditId(link.id); setError(""); setEditing(true);
  }
  function remove(id: string) {
    persist(links.filter(link => link.id !== id));
    if (editId === id) { resetForm(); setEditing(false); }
  }

  return (
    <section className="dashboard-fc-links" aria-label="Financial counselling useful links">
      <div className="dashboard-fc-links-title">
        <button type="button" className="dashboard-fc-link-manage" aria-label={editing ? "Close link editor" : "Add or edit Dashboard links"} title={editing ? "Close link editor" : "Add or edit links (up to 10)"} aria-expanded={editing} onClick={() => { setEditing(!editing); resetForm(); }}>
          {editing ? "×" : "+"}
        </button>
      </div>
      <nav className="dashboard-fc-links-items" aria-label="Financial counselling websites">
        {links.map(link => (
          <span className="dashboard-fc-link-entry" key={link.id}>
            <a href={link.url} target="_blank" rel="noopener noreferrer" title={link.label}>{link.label}</a>
            {editing && (
              <span className="dashboard-fc-link-operations">
                <button type="button" onClick={() => startEdit(link)} aria-label={`Edit ${link.label}`}>Edit</button>
                <button type="button" onClick={() => remove(link.id)} aria-label={`Remove ${link.label}`}>Remove</button>
              </span>
            )}
          </span>
        ))}
        {links.length === 0 && <small>No links saved. Add a useful site below.</small>}
      </nav>
      {editing && (
        <form className="dashboard-fc-link-editor" onSubmit={save}>
          <label>Link name<input type="text" value={name} maxLength={50} onChange={event => setName(event.target.value)} placeholder="e.g. National Debt Helpline" required /></label>
          <label>Website URL<input type="url" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://example.org.au/" required /></label>
          <button type="submit" disabled={!editId && links.length >= limit}>{editId ? "Save Changes" : "Add Link"}</button>
          {editId && <button type="button" onClick={resetForm}>Cancel Edit</button>}
          {error && <span className="dashboard-fc-link-error" role="alert">{error}</span>}
        </form>
      )}
    </section>
  );
}
