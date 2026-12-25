import type { CollageDesign, CollageStyle, FrameStyle, SlotState } from "./templates";
import { CANVAS_H, CANVAS_W, FONTS, layoutById } from "./templates";

// ------------------------------------------------------------------
// Pure canvas renderer for the 1080 × 1920 story collage.
// Returns slot rectangles (canvas px) for hit-testing in the editor.
// ------------------------------------------------------------------

export interface SlotBox {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  /** inner photo window (after frame padding), relative to the box's top-left */
  ix: number;
  iy: number;
  iw: number;
  ih: number;
}

export interface RenderOptions {
  selectedIndex?: number | null;
  placeholders?: boolean;
}

const MARGIN_X = 70;

function zones(style: CollageStyle): { top: number; bottom: number } {
  if (style.decoration === "magazine") return { top: 430, bottom: 300 };
  if (style.decoration === "cafe") return { top: 400, bottom: 340 };
  return { top: 360, bottom: 360 };
}

export function slotBoxes(design: Pick<CollageDesign, "style">): SlotBox[] {
  const { style } = design;
  const z = zones(style);
  const ax = MARGIN_X;
  const ay = z.top;
  const aw = CANVAS_W - MARGIN_X * 2;
  const ah = CANVAS_H - z.top - z.bottom;
  const gap = style.spacing;
  return layoutById(style.layoutId).slots.map((s) => {
    const x = ax + s.x * aw + gap / 2;
    const y = ay + s.y * ah + gap / 2;
    const w = s.w * aw - gap;
    const h = s.h * ah - gap;
    const pad = framePadding(style.frameStyle, w);
    return { x, y, w, h, rot: s.rot ?? 0, ix: pad.l, iy: pad.t, iw: w - pad.l - pad.r, ih: h - pad.t - pad.b };
  });
}

function framePadding(frame: FrameStyle, w: number): { l: number; r: number; t: number; b: number } {
  if (frame === "polaroid") {
    const p = Math.max(16, w * 0.045);
    return { l: p, r: p, t: p, b: p * 3.4 };
  }
  if (frame === "postcard") return { l: 18, r: 18, t: 18, b: 18 };
  return { l: 0, r: 0, t: 0, b: 0 };
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-13, -3, -8, -14, 0, -6);
  ctx.bezierCurveTo(8, -14, 13, -3, 0, 7);
  ctx.fill();
  ctx.restore();
}

let grainCanvas: HTMLCanvasElement | null = null;
function grainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!grainCanvas) {
    grainCanvas = document.createElement("canvas");
    grainCanvas.width = 256;
    grainCanvas.height = 256;
    const g = grainCanvas.getContext("2d");
    if (g) {
      const img = g.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
  }
  return ctx.createPattern(grainCanvas, "repeat");
}

function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in c) c.letterSpacing = `${px}px`;
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, family: string, start: number, maxW: number, italic = false): number {
  let size = start;
  while (size > 18) {
    ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 4;
  }
  return size;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  return lines;
}

// ---------------- decorations ----------------

function drawBackground(ctx: CanvasRenderingContext2D, s: CollageStyle) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, s.background);
  g.addColorStop(1, s.background2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  switch (s.decoration) {
    case "amalfi": {
      for (let i = 0; i < CANVAS_W; i += 60) {
        ctx.fillStyle = (i / 60) % 2 === 0 ? s.textColor : "#FFFFFF";
        ctx.fillRect(i, 0, 60, 46);
        ctx.fillRect(i, CANVAS_H - 46, 60, 46);
      }
      const lemon = (x: number, y: number, r: number, a: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = "#3E8E41";
        ctx.beginPath();
        ctx.ellipse(r * 0.9, -r * 0.7, r * 0.75, r * 0.32, -0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.accent;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.35)";
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.25, r * 0.3, r * 0.15, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      lemon(110, 140, 58, -0.4);
      lemon(980, 190, 46, 0.5);
      lemon(140, CANVAS_H - 170, 44, 0.3);
      lemon(960, CANVAS_H - 150, 60, -0.3);
      break;
    }
    case "tuscan": {
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(38, 38, CANVAS_W - 76, CANVAS_H - 76);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(52, 52, CANVAS_W - 104, CANVAS_H - 104);
      const branch = (x: number, y: number, flip: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(flip, 1);
        ctx.strokeStyle = "#6B7B3A";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(110, -40, 230, -10);
        ctx.stroke();
        for (let i = 0; i < 7; i++) {
          const t = 20 + i * 30;
          ctx.fillStyle = i % 2 ? "#7D8F45" : "#5E6E30";
          ctx.beginPath();
          ctx.ellipse(t, -18 + (i % 2 ? 30 : -6) * 0.6, 24, 9, i % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#3D2A3A";
        ctx.beginPath();
        ctx.arc(200, 8, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      branch(90, 140, 1);
      branch(CANVAS_W - 90, CANVAS_H - 120, -1);
      break;
    }
    case "dolcevita": {
      ctx.fillStyle = "#0A0707";
      ctx.fillRect(0, 0, 54, CANVAS_H);
      ctx.fillRect(CANVAS_W - 54, 0, 54, CANVAS_H);
      ctx.fillStyle = "#2B2222";
      for (let y = 20; y < CANVAS_H; y += 64) {
        roundRectPath(ctx, 14, y, 26, 36, 6);
        ctx.fill();
        roundRectPath(ctx, CANVAS_W - 40, y, 26, 36, 6);
        ctx.fill();
      }
      break;
    }
    case "cafe": {
      const stripeW = 90;
      for (let i = 0; i < CANVAS_W; i += stripeW) {
        ctx.fillStyle = (i / stripeW) % 2 === 0 ? s.accent : "#8B3A2E";
        ctx.fillRect(i, 0, stripeW, 120);
        ctx.beginPath();
        ctx.arc(i + stripeW / 2, 120, stripeW / 2, 0, Math.PI);
        ctx.fill();
      }
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 200, CANVAS_W - 72, CANVAS_H - 236);
      break;
    }
    case "luxury": {
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, 120);
      ctx.lineTo(CANVAS_W - MARGIN_X, 120);
      ctx.moveTo(MARGIN_X, CANVAS_H - 110);
      ctx.lineTo(CANVAS_W - MARGIN_X, CANVAS_H - 110);
      ctx.stroke();
      break;
    }
    case "film": {
      const leak = ctx.createRadialGradient(CANVAS_W, 0, 40, CANVAS_W, 0, 700);
      leak.addColorStop(0, "rgba(255,140,60,.45)");
      leak.addColorStop(1, "rgba(255,140,60,0)");
      ctx.fillStyle = leak;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      const leak2 = ctx.createRadialGradient(0, CANVAS_H, 40, 0, CANVAS_H, 600);
      leak2.addColorStop(0, "rgba(232,176,75,.3)");
      leak2.addColorStop(1, "rgba(232,176,75,0)");
      ctx.fillStyle = leak2;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      break;
    }
    case "scrapbook": {
      ctx.strokeStyle = "rgba(230,73,128,.12)";
      ctx.lineWidth = 2;
      for (let y = 80; y < CANVAS_H; y += 56) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }
      [[120, 120, 50], [960, 230, 36], [90, 1650, 40], [990, 1780, 54], [540, 1830, 26], [880, 90, 24]].forEach(([x, y, r], i) =>
        heart(ctx, x, y, r, i % 2 ? "#B197FC" : s.accent),
      );
      break;
    }
    case "beige": {
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath();
      ctx.moveTo(140, CANVAS_H - 200);
      ctx.lineTo(140, 640);
      ctx.arc(540, 640, 400, Math.PI, 0);
      ctx.lineTo(940, CANVAS_H - 200);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "bw": {
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, CANVAS_W - 72, CANVAS_H - 72);
      break;
    }
    case "floral": {
      ctx.fillStyle = "#FFFFFF";
      for (let x = 0; x <= CANVAS_W; x += 54) {
        ctx.beginPath();
        ctx.arc(x, 0, 34, 0, Math.PI * 2);
        ctx.arc(x, CANVAS_H, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(214,51,108,.35)";
      ctx.lineWidth = 2;
      for (let x = 27; x <= CANVAS_W; x += 54) {
        ctx.beginPath();
        ctx.arc(x, 44, 6, 0, Math.PI * 2);
        ctx.arc(x, CANVAS_H - 44, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      const flower = (x: number, y: number, r: number) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          ctx.fillStyle = i % 2 ? "#F7A8C3" : "#F9C2D5";
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.55, r * 0.38, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#F5C518";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
      };
      flower(110, 170, 52);
      flower(190, 120, 30);
      flower(970, CANVAS_H - 180, 56);
      flower(880, CANVAS_H - 120, 30);
      break;
    }
    case "magazine": {
      ctx.fillStyle = s.accent;
      ctx.fillRect(MARGIN_X, 360, CANVAS_W - MARGIN_X * 2, 6);
      ctx.fillStyle = "#111";
      for (let i = 0; i < 26; i++) {
        const bw = i % 3 === 0 ? 6 : 3;
        ctx.fillRect(CANVAS_W - 260 + i * 7, CANVAS_H - 150, bw, 80);
      }
      break;
    }
  }
}

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  box: SlotBox,
  slot: SlotState,
  s: CollageStyle,
  idx: number,
  opts: RenderOptions,
) {
  ctx.save();
  ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
  if (box.rot) ctx.rotate((box.rot * Math.PI) / 180);
  const left = -box.w / 2;
  const top = -box.h / 2;

  // frame base
  if (s.frameStyle === "polaroid" || s.frameStyle === "postcard") {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.28)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = s.borderColor;
    ctx.fillRect(left, top, box.w, box.h);
    ctx.restore();
  }

  const px = left + box.ix;
  const py = top + box.iy;
  const radius = s.frameStyle === "rounded" ? 36 : 0;

  ctx.save();
  roundRectPath(ctx, px, py, box.iw, box.ih, radius);
  ctx.clip();
  if (img && img.naturalWidth > 0) {
    const scale = Math.max(box.iw / img.naturalWidth, box.ih / img.naturalHeight) * slot.zoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const ox = dw - box.iw;
    const oy = dh - box.ih;
    const dx = px - ox / 2 - (slot.offsetX * ox) / 2;
    const dy = py - oy / 2 - (slot.offsetY * oy) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
    if (s.grayscale) {
      ctx.globalCompositeOperation = "saturation";
      ctx.fillStyle = "#808080";
      ctx.fillRect(px, py, box.iw, box.ih);
      ctx.globalCompositeOperation = "source-over";
    }
  } else if (opts.placeholders) {
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillRect(px, py, box.iw, box.ih);
    ctx.fillStyle = "rgba(120,80,100,.7)";
    ctx.font = `600 40px ${FONTS.jakarta.family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`+ photo ${idx + 1}`, px + box.iw / 2, py + box.ih / 2);
  }
  ctx.restore();

  if (s.frameStyle === "thin") {
    ctx.strokeStyle = s.borderColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(px, py, box.iw, box.ih);
  }
  if (s.frameStyle === "postcard") {
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = s.textColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.strokeRect(left + 8, top + 8, box.w - 16, box.h - 16);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  if (s.decoration === "scrapbook" || s.decoration === "film") {
    ctx.fillStyle = s.decoration === "scrapbook" ? "rgba(247,131,172,.55)" : "rgba(240,225,190,.6)";
    ctx.save();
    ctx.translate(0, top + 4);
    ctx.rotate(-0.05);
    ctx.fillRect(-80, -22, 160, 44);
    ctx.restore();
  }

  if (opts.selectedIndex === idx) {
    ctx.setLineDash([22, 14]);
    ctx.strokeStyle = "#E64980";
    ctx.lineWidth = 8;
    ctx.strokeRect(left - 8, top - 8, box.w + 16, box.h + 16);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawText(ctx: CanvasRenderingContext2D, d: CollageDesign) {
  const s = d.style;
  const fam = FONTS[s.font].family;
  const pixel = s.font === "pixel";
  const z = zones(s);
  const maxW = CANVAS_W - MARGIN_X * 2 - 40;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = s.textColor;

  if (s.decoration === "magazine") {
    const size = fitFont(ctx, d.title || "AMORE", "900", fam, 230, maxW);
    ctx.fillStyle = s.accent;
    ctx.fillText(d.title || "AMORE", CANVAS_W / 2, 300);
    ctx.fillStyle = s.textColor;
    if (d.initials) {
      setSpacing(ctx, 8);
      ctx.font = `700 30px ${fam}`;
      ctx.fillText(d.initials.toUpperCase(), CANVAS_W / 2, 300 - size - 6 > 40 ? 300 - size + 10 : 70);
      setSpacing(ctx, 0);
    }
  } else {
    const topBase = s.decoration === "cafe" ? 230 : 160;
    if (d.initials) {
      setSpacing(ctx, 10);
      ctx.font = `700 ${pixel ? 22 : 34}px ${fam}`;
      ctx.fillStyle = s.accent;
      ctx.fillText(d.initials.toUpperCase(), CANVAS_W / 2, topBase);
      setSpacing(ctx, 0);
    }
    if (d.title) {
      ctx.fillStyle = s.textColor;
      fitFont(ctx, d.title, "700", fam, pixel ? 56 : 104, maxW, s.font === "playfair" && s.decoration !== "luxury");
      ctx.fillText(d.title, CANVAS_W / 2, topBase + (pixel ? 110 : 130));
    }
  }

  // footer
  const footTop = CANVAS_H - z.bottom;
  if (d.quote) {
    ctx.fillStyle = s.textColor;
    ctx.font = `${pixel ? "" : "italic "}400 ${pixel ? 24 : 46}px ${fam}`;
    const lines = wrapLines(ctx, d.quote, maxW, 2);
    lines.forEach((l, i) => ctx.fillText(l, CANVAS_W / 2, footTop + 110 + i * (pixel ? 40 : 58)));
  }
  const meta = [d.date, d.location].filter(Boolean).join("  ·  ");
  if (meta) {
    setSpacing(ctx, 6);
    ctx.fillStyle = s.accent;
    ctx.font = `600 ${pixel ? 18 : 32}px ${FONTS[s.font === "pixel" ? "pixel" : "jakarta"].family}`;
    fitFont(ctx, meta.toUpperCase(), "600", FONTS[s.font === "pixel" ? "pixel" : "jakarta"].family, pixel ? 18 : 32, maxW);
    ctx.fillText(meta.toUpperCase(), CANVAS_W / 2, footTop + 250);
    setSpacing(ctx, 0);
  }
  if (s.decoration !== "magazine") heart(ctx, CANVAS_W / 2, footTop + 300, 26, s.accent);
}

export function renderCollage(
  ctx: CanvasRenderingContext2D,
  design: CollageDesign,
  images: Map<string, HTMLImageElement>,
  opts: RenderOptions = {},
): SlotBox[] {
  const s = design.style;
  ctx.save();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground(ctx, s);
  const boxes = slotBoxes(design);
  boxes.forEach((box, i) => {
    const slot = design.slots[i];
    if (!slot) return;
    drawPhoto(ctx, slot.photoId ? images.get(slot.photoId) : undefined, box, slot, s, i, opts);
  });
  drawText(ctx, design);
  if (s.grain) {
    const pat = grainPattern(ctx);
    if (pat) {
      ctx.globalAlpha = 0.07;
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  return boxes;
}

// ---------------- image + font loading ----------------

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  let p = imageCache.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      if (url.startsWith("https://res.cloudinary.com/")) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => {
        imageCache.delete(url);
        reject(new Error("image failed"));
      };
      img.src = url;
    });
    imageCache.set(url, p);
  }
  return p;
}

export async function ensureFonts(): Promise<void> {
  if (!document.fonts) return;
  const loads = Object.values(FONTS).flatMap((f) => [
    document.fonts.load(`700 60px ${f.family}`),
    document.fonts.load(`italic 400 40px ${f.family}`),
    document.fonts.load(`400 40px ${f.family}`),
  ]);
  await Promise.allSettled(loads);
}

export async function exportCollage(
  design: CollageDesign,
  images: Map<string, HTMLImageElement>,
  type: "image/png" | "image/jpeg",
  width = CANVAS_W,
): Promise<Blob | null> {
  await ensureFonts();
  const canvas = document.createElement("canvas");
  const scale = width / CANVAS_W;
  canvas.width = Math.round(CANVAS_W * scale);
  canvas.height = Math.round(CANVAS_H * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(scale, scale);
  renderCollage(ctx, design, images, { placeholders: false });
  return new Promise((r) => canvas.toBlob(r, type, type === "image/jpeg" ? 0.93 : undefined));
}
