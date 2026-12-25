// ------------------------------------------------------------------
// Collage templates & layouts for the 1080 × 1920 Instagram Story canvas.
// ------------------------------------------------------------------

export const CANVAS_W = 1080;
export const CANVAS_H = 1920;

export type FrameStyle = "none" | "thin" | "rounded" | "polaroid" | "postcard";
export type Decoration =
  | "amalfi"
  | "tuscan"
  | "dolcevita"
  | "cafe"
  | "luxury"
  | "film"
  | "scrapbook"
  | "beige"
  | "bw"
  | "floral"
  | "magazine";

export type FontKey = "playfair" | "lora" | "outfit" | "jakarta" | "dmsans" | "pixel";

export const FONTS: Record<FontKey, { label: string; family: string }> = {
  playfair: { label: "Playfair (classic serif)", family: "'Playfair Display Variable', Georgia, serif" },
  lora: { label: "Lora (letter serif)", family: "'Lora Variable', Georgia, serif" },
  outfit: { label: "Outfit (modern)", family: "'Outfit Variable', sans-serif" },
  jakarta: { label: "Jakarta (clean)", family: "'Plus Jakarta Sans Variable', sans-serif" },
  dmsans: { label: "DM Sans (minimal)", family: "'DM Sans Variable', sans-serif" },
  pixel: { label: "Pixel (Love.exe)", family: "'Press Start 2P', monospace" },
};

/** Slot rectangle as fractions of the photo area (0..1), optional rotation in degrees. */
export interface SlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
  rot?: number;
}

export interface Layout {
  id: string;
  label: string;
  slots: SlotRect[];
}

export const LAYOUTS: Layout[] = [
  { id: "single", label: "Single hero", slots: [{ x: 0, y: 0, w: 1, h: 1 }] },
  { id: "duo", label: "Duo stacked", slots: [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }] },
  {
    id: "trio",
    label: "Hero + two",
    slots: [
      { x: 0, y: 0, w: 1, h: 0.58 },
      { x: 0, y: 0.58, w: 0.5, h: 0.42 },
      { x: 0.5, y: 0.58, w: 0.5, h: 0.42 },
    ],
  },
  {
    id: "quad",
    label: "Grid of four",
    slots: [
      { x: 0, y: 0, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0, w: 0.5, h: 0.5 },
      { x: 0, y: 0.5, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    ],
  },
  {
    id: "mosaic",
    label: "Editorial mosaic",
    slots: [
      { x: 0, y: 0, w: 0.62, h: 0.6 },
      { x: 0.62, y: 0, w: 0.38, h: 0.3 },
      { x: 0.62, y: 0.3, w: 0.38, h: 0.3 },
      { x: 0, y: 0.6, w: 0.38, h: 0.4 },
      { x: 0.38, y: 0.6, w: 0.62, h: 0.4 },
    ],
  },
  {
    id: "strip",
    label: "Film strip",
    slots: [
      { x: 0.1, y: 0, w: 0.8, h: 0.25 },
      { x: 0.1, y: 0.25, w: 0.8, h: 0.25 },
      { x: 0.1, y: 0.5, w: 0.8, h: 0.25 },
      { x: 0.1, y: 0.75, w: 0.8, h: 0.25 },
    ],
  },
  {
    id: "scatter",
    label: "Scattered polaroids",
    slots: [
      { x: 0.04, y: 0.0, w: 0.58, h: 0.4, rot: -5 },
      { x: 0.4, y: 0.28, w: 0.56, h: 0.38, rot: 4 },
      { x: 0.06, y: 0.58, w: 0.56, h: 0.4, rot: -3 },
    ],
  },
];

export interface CollageStyle {
  layoutId: string;
  background: string;
  background2: string;
  accent: string;
  textColor: string;
  borderColor: string;
  frameStyle: FrameStyle;
  spacing: number;
  font: FontKey;
  decoration: Decoration;
  grain: boolean;
  grayscale: boolean;
}

export interface CollageTemplate {
  id: string;
  name: string;
  group: "Italian" | "Elegant";
  blurb: string;
  style: CollageStyle;
  defaults: { title: string; quote: string };
}

export const TEMPLATES: CollageTemplate[] = [
  {
    id: "amalfi",
    name: "Amalfi Coast",
    group: "Italian",
    blurb: "Mediterranean blue, lemons & postcard frames",
    style: { layoutId: "trio", background: "#EAF4FB", background2: "#CFE6F7", accent: "#F5C518", textColor: "#16467A", borderColor: "#FFFFFF", frameStyle: "postcard", spacing: 26, font: "playfair", decoration: "amalfi", grain: false, grayscale: false },
    defaults: { title: "Amore al mare", quote: "Every road leads back to you." },
  },
  {
    id: "tuscan",
    name: "Tuscan Romance",
    group: "Italian",
    blurb: "Warm cream, terracotta & olive branches",
    style: { layoutId: "mosaic", background: "#F5EBDD", background2: "#EBD9C2", accent: "#C0643B", textColor: "#5A3420", borderColor: "#FFF9F0", frameStyle: "thin", spacing: 20, font: "lora", decoration: "tuscan", grain: true, grayscale: false },
    defaults: { title: "Our Tuscan Summer", quote: "Slow mornings, warm hearts." },
  },
  {
    id: "dolcevita",
    name: "La Dolce Vita",
    group: "Italian",
    blurb: "Retro Italian cinema & film grain",
    style: { layoutId: "strip", background: "#1A1414", background2: "#2A1E1E", accent: "#D7263D", textColor: "#F6E9D7", borderColor: "#0C0909", frameStyle: "thin", spacing: 22, font: "playfair", decoration: "dolcevita", grain: true, grayscale: false },
    defaults: { title: "La Dolce Vita", quote: "Starring: us." },
  },
  {
    id: "cafe",
    name: "Italian Café",
    group: "Italian",
    blurb: "Espresso tones & striped awnings",
    style: { layoutId: "quad", background: "#3B2620", background2: "#2A1A15", accent: "#E9D8BF", textColor: "#F4E7D3", borderColor: "#E9D8BF", frameStyle: "rounded", spacing: 22, font: "dmsans", decoration: "cafe", grain: false, grayscale: false },
    defaults: { title: "Un caffè con te", quote: "You're my favourite order." },
  },
  {
    id: "luxury",
    name: "Minimalist Luxury",
    group: "Elegant",
    blurb: "Editorial whitespace & fine lines",
    style: { layoutId: "duo", background: "#F7F4EF", background2: "#F7F4EF", accent: "#111111", textColor: "#111111", borderColor: "#111111", frameStyle: "none", spacing: 34, font: "playfair", decoration: "luxury", grain: false, grayscale: false },
    defaults: { title: "Chapter One", quote: "Quietly, completely yours." },
  },
  {
    id: "film",
    name: "Vintage Film & Polaroid",
    group: "Elegant",
    blurb: "Faded film tones & instant photos",
    style: { layoutId: "scatter", background: "#2B2723", background2: "#1D1A17", accent: "#E8B04B", textColor: "#F3E9D8", borderColor: "#FBF8F2", frameStyle: "polaroid", spacing: 10, font: "lora", decoration: "film", grain: true, grayscale: false },
    defaults: { title: "Developed with love", quote: "Some moments deserve a frame." },
  },
  {
    id: "scrapbook",
    name: "Soft Romantic Scrapbook",
    group: "Elegant",
    blurb: "Pink paper, tape & little hearts",
    style: { layoutId: "scatter", background: "#FCE8EC", background2: "#E5DBFF", accent: "#E64980", textColor: "#4A2838", borderColor: "#FFFFFF", frameStyle: "polaroid", spacing: 10, font: "lora", decoration: "scrapbook", grain: false, grayscale: false },
    defaults: { title: "Our little moments", quote: "Player One + Player Two ♡" },
  },
  {
    id: "beige",
    name: "Beige & Neutral",
    group: "Elegant",
    blurb: "Calm, clean and quietly aesthetic",
    style: { layoutId: "trio", background: "#EDE4D8", background2: "#E3D7C7", accent: "#9C8468", textColor: "#4B3F33", borderColor: "#F8F3EC", frameStyle: "rounded", spacing: 28, font: "outfit", decoration: "beige", grain: false, grayscale: false },
    defaults: { title: "soft days with you", quote: "simple, slow, ours." },
  },
  {
    id: "bw",
    name: "Classic Black & White",
    group: "Elegant",
    blurb: "Timeless monochrome photography",
    style: { layoutId: "quad", background: "#0E0E0E", background2: "#0E0E0E", accent: "#FFFFFF", textColor: "#FFFFFF", borderColor: "#FFFFFF", frameStyle: "thin", spacing: 18, font: "playfair", decoration: "bw", grain: true, grayscale: true },
    defaults: { title: "Timeless", quote: "In every shade, it's you." },
  },
  {
    id: "floral",
    name: "Elegant Floral & Lace",
    group: "Elegant",
    blurb: "Lace scallops & soft blossoms",
    style: { layoutId: "duo", background: "#FFF7F9", background2: "#FDE8EE", accent: "#D6336C", textColor: "#6B2A45", borderColor: "#FFFFFF", frameStyle: "rounded", spacing: 30, font: "playfair", decoration: "floral", grain: false, grayscale: false },
    defaults: { title: "In full bloom", quote: "Love grows here." },
  },
  {
    id: "magazine",
    name: "Magazine Layout",
    group: "Elegant",
    blurb: "Cover-story masthead & bold grid",
    style: { layoutId: "mosaic", background: "#FFFFFF", background2: "#FFFFFF", accent: "#D7263D", textColor: "#111111", borderColor: "#111111", frameStyle: "none", spacing: 14, font: "playfair", decoration: "magazine", grain: false, grayscale: false },
    defaults: { title: "AMORE", quote: "The anniversary issue — 365 days of us." },
  },
];

export interface SlotState {
  photoId: string | null;
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export interface CollageDesign {
  id: string;
  name: string;
  templateId: string;
  style: CollageStyle;
  slots: SlotState[];
  title: string;
  date: string;
  initials: string;
  quote: string;
  location: string;
  updatedAt: number;
  thumbnail?: string;
}

export function layoutById(id: string): Layout {
  return LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];
}

export function templateById(id: string): CollageTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export function emptySlot(photoId: string | null = null): SlotState {
  return { photoId, zoom: 1, offsetX: 0, offsetY: 0 };
}

/** Resize the slot list to match a layout, keeping existing photos in order. */
export function fitSlots(slots: SlotState[], layoutId: string, fallbackPhotos: string[] = []): SlotState[] {
  const n = layoutById(layoutId).slots.length;
  const out: SlotState[] = [];
  // A design with no photos yet gets auto-filled; otherwise keep the user's choices.
  const allEmpty = slots.every((s) => !s.photoId);
  const base = allEmpty ? [] : slots;
  const used = new Set(base.map((s) => s.photoId).filter(Boolean) as string[]);
  const spare = fallbackPhotos.filter((p) => !used.has(p));
  for (let i = 0; i < n; i++) {
    out.push(base[i] ?? emptySlot(spare.shift() ?? null));
  }
  return out;
}
