export type DashboardImagePreset = { id: string; name: string; animal?: string; background: string };

export type DashboardBrandingImage = {
  selectedImage: string;
  showDashboardImage: boolean;
  imagePosition: string;
  imageSize: string;
  imageStyle: string;
  imageEmphasis: string;
  imageAction: string;
  customImageFile: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export const dashboardImageStorageKey = "client-engagement-dashboard-branding";

export const dashboardImagePresets: DashboardImagePreset[] = [
  { id: "koala", name: "Koala", animal: "koala", background: "transparent" },
  { id: "kangaroo", name: "Kangaroo", animal: "kangaroo", background: "transparent" },
  { id: "bird", name: "Bird", animal: "bird", background: "transparent" },
  { id: "bear", name: "Bear", animal: "bear", background: "transparent" },
  { id: "beaver", name: "Beaver", animal: "beaver", background: "transparent" },
  { id: "cockatoo", name: "Cockatoo", animal: "cockatoo", background: "transparent" },
  { id: "echidna", name: "Echidna", animal: "echidna", background: "transparent" },
  { id: "dolphin", name: "Dolphin", animal: "dolphin", background: "transparent" },
  { id: "sheep", name: "Sheep", animal: "sheep", background: "transparent" },
  { id: "platypus", name: "Platypus", animal: "platypus", background: "transparent" },
  { id: "wombat", name: "Wombat", animal: "wombat", background: "transparent" },
  { id: "toy-brick-person", name: "Toy Brick Person", animal: "toy-brick-person", background: "transparent" },
  { id: "none", name: "No Image", background: "transparent" }
];

export const defaultDashboardBrandingImage: DashboardBrandingImage = {
  selectedImage: "none",
  showDashboardImage: false,
  imagePosition: "Upper Right",
  imageSize: "Medium",
  imageStyle: "Rounded Card",
  imageEmphasis: "Subtle",
  customImageFile: "",
  imageAction: "No action",
  x: 74,
  y: 0,
  width: 180,
  height: 200
};

export function readDashboardBrandingImage(): DashboardBrandingImage {
  const stored = sessionStorage.getItem(dashboardImageStorageKey);
  if (!stored) return { ...defaultDashboardBrandingImage };
  const value: unknown = JSON.parse(stored);
  if (!isDashboardBrandingImage(value)) return { ...defaultDashboardBrandingImage };
  return value;
}

export function saveDashboardBrandingImage(value: DashboardBrandingImage) {
  sessionStorage.setItem(dashboardImageStorageKey, JSON.stringify(value));
}

function isDashboardBrandingImage(value: unknown): value is DashboardBrandingImage {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.selectedImage === "string"
    && typeof candidate.showDashboardImage === "boolean"
    && typeof candidate.imagePosition === "string"
    && typeof candidate.imageSize === "string"
    && typeof candidate.imageStyle === "string"
    && typeof candidate.imageEmphasis === "string"
    && typeof candidate.imageAction === "string"
    && typeof candidate.customImageFile === "string"
    && typeof candidate.x === "number"
    && typeof candidate.y === "number"
    && typeof candidate.width === "number"
    && typeof candidate.height === "number";
}
