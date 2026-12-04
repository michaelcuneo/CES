const key = "client-engagement-cds-links";
export function readCdsLinks(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string,string] => typeof entry[1] === "string" && /^https?:\/\//i.test(entry[1])));
  } catch { return {}; }
}
export function saveCdsLink(clientId: string, url: string) {
  const parsed = new URL(url);
  if (!["https:","http:"].includes(parsed.protocol)) throw new Error("Enter a valid http or https link.");
  const links = { ...readCdsLinks(), [clientId]: parsed.toString() };
  window.localStorage.setItem(key, JSON.stringify(links));
  window.dispatchEvent(new Event("ces-cds-links-changed"));
  return parsed.toString();
}
