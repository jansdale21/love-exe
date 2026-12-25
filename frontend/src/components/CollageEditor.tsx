import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ArrowDown, ArrowUp, Download, ImagePlus, Save, Share2, X } from "lucide-react";
import { toast } from "sonner";
import type { CollageDesign, FontKey, FrameStyle } from "@/collage/templates";
import { CANVAS_H, CANVAS_W, FONTS, LAYOUTS, TEMPLATES, emptySlot, fitSlots, templateById } from "@/collage/templates";
import type { SlotBox } from "@/collage/render";
import { ensureFonts, exportCollage, loadImage, renderCollage } from "@/collage/render";
import type { Photo } from "@/lib/photos";
import { collages } from "@/lib/collages";
import { appConfig } from "@/config/appConfig";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const FRAME_LABELS: Record<FrameStyle, string> = {
  none: "No frame",
  thin: "Fine line",
  rounded: "Soft rounded",
  polaroid: "Polaroid",
  postcard: "Postcard",
};

export function newDesign(templateId: string, photoIds: string[]): CollageDesign {
  const t = templateById(templateId);
  return {
    id: crypto.randomUUID(),
    name: t.name,
    templateId: t.id,
    style: { ...t.style },
    slots: fitSlots([], t.style.layoutId, photoIds),
    title: t.defaults.title,
    date: appConfig.dateInvitation.date,
    initials: "B ♡ P2",
    quote: t.defaults.quote,
    location: "",
    updatedAt: Date.now(),
  };
}

async function loadAll(photos: Photo[], ids: Array<string | null>): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  await Promise.all(
    ids.map(async (id) => {
      if (!id) return;
      const p = photos.find((x) => x.id === id);
      if (!p) return;
      try {
        map.set(id, await loadImage(p.url));
      } catch {
        /* missing photo renders as empty slot */
      }
    }),
  );
  return map;
}

function slider(label: string, value: number, min: number, max: number, step: number, onChange: (v: number) => void, testId: string) {
  return (
    <label className="block">
      <span className="flex justify-between text-[11px] font-semibold text-rose-muted">
        {label} <span>{value.toFixed(step < 1 ? 2 : 0)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#E64980]" data-testid={testId} />
    </label>
  );
}

export default function CollageEditor({
  photos,
  initial,
  onSaved,
  onChange,
}: {
  photos: Photo[];
  initial: CollageDesign;
  onSaved?: () => void;
  /** Keeps the parent's copy current so unsaved edits survive tab switches. */
  onChange?: (d: CollageDesign) => void;
}) {
  const [design, setDesign] = useState<CollageDesign>(initial);
  const [selected, setSelected] = useState<number | null>(0);
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(new Map());
  const [fontsReady, setFontsReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boxesRef = useRef<SlotBox[]>([]);
  const dragRef = useRef<{ idx: number; x: number; y: number } | null>(null);
  const syncedDesignRef = useRef(initial);

  useEffect(() => {
    if (initial === syncedDesignRef.current) return;
    syncedDesignRef.current = initial;
    setDesign(initial);
  }, [initial]);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    syncedDesignRef.current = design;
    onChangeRef.current?.(design);
  }, [design]);
  useEffect(() => {
    void ensureFonts().then(() => setFontsReady(true));
  }, []);

  const slotIds = useMemo(() => design.slots.map((s) => s.photoId), [design.slots]);
  useEffect(() => {
    let alive = true;
    void loadAll(photos, slotIds).then((m) => alive && setImages(m));
    return () => {
      alive = false;
    };
  }, [photos, slotIds]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      boxesRef.current = renderCollage(ctx, design, images, { selectedIndex: selected, placeholders: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [design, images, selected, fontsReady]);

  const patch = (p: Partial<CollageDesign>) => setDesign((d) => ({ ...d, ...p }));
  const patchStyle = (p: Partial<CollageDesign["style"]>) => setDesign((d) => ({ ...d, style: { ...d.style, ...p } }));
  const patchSlot = (i: number, p: Partial<CollageDesign["slots"][number]>) =>
    setDesign((d) => ({ ...d, slots: d.slots.map((s, j) => (j === i ? { ...s, ...p } : s)) }));

  const applyTemplate = (id: string) => {
    const t = templateById(id);
    playSfx("click");
    setDesign((d) => ({
      ...d,
      templateId: t.id,
      name: d.name === templateById(d.templateId).name ? t.name : d.name,
      style: { ...t.style },
      slots: fitSlots(d.slots, t.style.layoutId, photos.map((p) => p.id)),
      title: t.defaults.title,
      quote: t.defaults.quote,
    }));
    setSelected(0);
  };

  const moveSlot = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= design.slots.length) return;
    setDesign((d) => {
      const slots = [...d.slots];
      [slots[i], slots[j]] = [slots[j], slots[i]];
      return { ...d, slots };
    });
    setSelected(j);
  };

  // ---- canvas interaction: tap to select, drag to reposition ----
  const toCanvas = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * CANVAS_W, y: ((e.clientY - r.top) / r.height) * CANVAS_H, scale: CANVAS_W / r.width };
  };
  const hit = (x: number, y: number) => {
    for (let i = boxesRef.current.length - 1; i >= 0; i--) {
      const b = boxesRef.current[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return i;
    }
    return null;
  };
  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = toCanvas(e);
    const idx = hit(p.x, p.y);
    setSelected(idx);
    if (idx != null) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { idx, x: p.x, y: p.y };
    }
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const p = toCanvas(e);
    const box = boxesRef.current[d.idx];
    const slot = design.slots[d.idx];
    const img = slot?.photoId ? images.get(slot.photoId) : undefined;
    if (!box || !slot || !img) return;
    const scale = Math.max(box.iw / img.naturalWidth, box.ih / img.naturalHeight) * slot.zoom;
    const ox = img.naturalWidth * scale - box.iw;
    const oy = img.naturalHeight * scale - box.ih;
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    dragRef.current = { ...d, x: p.x, y: p.y };
    patchSlot(d.idx, {
      offsetX: ox > 1 ? Math.max(-1, Math.min(1, slot.offsetX - (dx * 2) / ox)) : 0,
      offsetY: oy > 1 ? Math.max(-1, Math.min(1, slot.offsetY - (dy * 2) / oy)) : 0,
    });
  };
  const onUp = () => {
    dragRef.current = null;
  };

  const fileName = (ext: string) => `love-exe-${design.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${ext}`;

  const download = async (type: "image/png" | "image/jpeg") => {
    setBusy(true);
    const blob = await exportCollage(design, images, type);
    setBusy(false);
    if (!blob) {
      toast.error("Couldn't create the image — please try again.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName(type === "image/png" ? "png" : "jpg");
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast.success("Collage downloaded — 1080 × 1920 ♡");
  };

  const share = async () => {
    setBusy(true);
    const blob = await exportCollage(design, images, "image/png");
    setBusy(false);
    if (!blob) return;
    const file = new File([blob], fileName("png"), { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: design.name });
      } catch {
        /* user cancelled */
      }
    } else {
      toast("Sharing isn't supported on this browser — use Download instead ♡");
    }
  };

  const save = async () => {
    setBusy(true);
    const blob = await exportCollage(design, images, "image/jpeg", 270);
    const thumbnail = blob
      ? await new Promise<string>((r) => {
          const fr = new FileReader();
          fr.onload = () => r(String(fr.result));
          fr.readAsDataURL(blob);
        })
      : undefined;
    setBusy(false);
    const ok = collages.save({ ...design, thumbnail, updatedAt: Date.now() });
    if (ok) {
      playSfx("accept");
      toast.success("Saved to your Collage Collection ♡");
      onSaved?.();
    } else {
      toast.error("This device's storage is full — delete an older collage first.");
    }
  };

  const sel = selected != null ? design.slots[selected] : null;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]" data-testid="collage-editor">
      {/* preview */}
      <div className="lg:sticky lg:top-20 lg:self-start">
        <div className="glass-card p-3">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="mx-auto block w-full max-w-[340px] rounded-xl shadow-lg"
            style={{ aspectRatio: "9 / 16", touchAction: "none", cursor: "grab" }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            data-testid="collage-canvas"
          />
          <p className="mt-2 text-center text-[11px] text-rose-muted">Tap a photo to select it · drag to reposition · 1080 × 1920 story</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={save} disabled={busy} className="btn-love col-span-2 rounded-full" data-testid="collage-save-button">
            <Save className="mr-1.5 h-4 w-4" /> Save to Collection
          </Button>
          <Button onClick={() => download("image/png")} disabled={busy} variant="outline" className="rounded-full" data-testid="collage-download-png">
            <Download className="mr-1.5 h-4 w-4" /> PNG
          </Button>
          <Button onClick={() => download("image/jpeg")} disabled={busy} variant="outline" className="rounded-full" data-testid="collage-download-jpg">
            <Download className="mr-1.5 h-4 w-4" /> JPG
          </Button>
          {canShare && (
            <Button onClick={share} disabled={busy} variant="outline" className="col-span-2 rounded-full" data-testid="collage-share-button">
              <Share2 className="mr-1.5 h-4 w-4" /> Share to Stories
            </Button>
          )}
        </div>
      </div>

      {/* controls */}
      <div className="space-y-4">
        <div className="glass-card p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-rose-muted">Template</p>
          {(["Italian", "Elegant"] as const).map((group) => (
            <div key={group} className="mb-2">
              <p className="mb-1.5 text-[11px] font-semibold text-pastel-purple-deep">{group === "Italian" ? "Italian-inspired" : "Elegant & aesthetic"}</p>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATES.filter((t) => t.group === group).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => applyTemplate(t.id)}
                    title={t.blurb}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      design.templateId === t.id ? "border-heart bg-heart/10 text-heart" : "border-white/70 bg-white/70 text-rose-deep hover:bg-white"
                    }`}
                    data-testid={`collage-template-${t.id}`}
                  >
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: `linear-gradient(135deg, ${t.style.background}, ${t.style.accent})` }} />
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="glass-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-muted">Photos & layout</p>
            <Select value={design.style.layoutId} onValueChange={(v) => setDesign((d) => ({ ...d, style: { ...d.style, layoutId: v }, slots: fitSlots(d.slots, v, photos.map((p) => p.id)) }))}>
              <SelectTrigger size="sm" className="w-44 bg-white/80" data-testid="collage-layout-select">
                <SelectValue>{(v) => LAYOUTS.find((l) => l.id === v)?.label ?? ""}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {LAYOUTS.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.label} ({l.slots.length})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            {design.slots.map((s, i) => {
              const p = photos.find((x) => x.id === s.photoId);
              return (
                <div
                  key={i}
                  className={`flex items-center gap-2 rounded-2xl border p-2 ${selected === i ? "border-heart bg-heart/5" : "border-white/70 bg-white/60"}`}
                  onClick={() => setSelected(i)}
                  data-testid={`collage-slot-${i}`}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(i);
                      setPickerFor(i);
                    }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-heart/40 bg-white"
                    aria-label={`Choose photo for slot ${i + 1}`}
                    data-testid={`collage-slot-pick-${i}`}
                  >
                    {p ? <img src={p.url} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-4 w-4 text-heart" />}
                  </button>
                  <span className="min-w-0 flex-1 truncate text-xs text-rose-deep">{p ? p.caption || `Photo ${i + 1}` : `Slot ${i + 1} — empty`}</span>
                  <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); moveSlot(i, -1); }} disabled={i === 0} aria-label="Move earlier" data-testid={`collage-slot-up-${i}`}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); moveSlot(i, 1); }} disabled={i === design.slots.length - 1} aria-label="Move later" data-testid={`collage-slot-down-${i}`}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  {s.photoId && (
                    <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); patchSlot(i, emptySlot()); }} aria-label="Clear slot" data-testid={`collage-slot-clear-${i}`}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
          {sel && sel.photoId && selected != null && (
            <div className="mt-3 space-y-2 rounded-2xl bg-white/60 p-3" data-testid="collage-crop-controls">
              <p className="text-[11px] font-bold text-heart">Crop & position — slot {selected + 1}</p>
              {slider("Zoom", sel.zoom, 1, 3, 0.01, (v) => patchSlot(selected, { zoom: v }), "collage-zoom-slider")}
              {slider("Left ↔ Right", sel.offsetX, -1, 1, 0.01, (v) => patchSlot(selected, { offsetX: v }), "collage-offsetx-slider")}
              {slider("Up ↕ Down", sel.offsetY, -1, 1, 0.01, (v) => patchSlot(selected, { offsetY: v }), "collage-offsety-slider")}
            </div>
          )}
        </div>

        <div className="glass-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-muted sm:col-span-2">Words</p>
          {(
            [
              ["title", "Title"],
              ["initials", "Initials"],
              ["date", "Anniversary date"],
              ["location", "Location caption"],
            ] as const
          ).map(([k, label]) => (
            <div key={k}>
              <Label className="mb-1 text-[11px] text-rose-muted">{label}</Label>
              <Input value={design[k]} maxLength={60} onChange={(e) => patch({ [k]: e.target.value })} className="bg-white/80" data-testid={`collage-text-${k}`} />
            </div>
          ))}
          <div className="sm:col-span-2">
            <Label className="mb-1 text-[11px] text-rose-muted">Love quote</Label>
            <Input value={design.quote} maxLength={110} onChange={(e) => patch({ quote: e.target.value })} className="bg-white/80" data-testid="collage-text-quote" />
          </div>
          <div className="sm:col-span-2">
            <Label className="mb-1 text-[11px] text-rose-muted">Collage name (for your collection)</Label>
            <Input value={design.name} maxLength={50} onChange={(e) => patch({ name: e.target.value })} className="bg-white/80" data-testid="collage-name-input" />
          </div>
        </div>

        <div className="glass-card grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
          <p className="col-span-2 text-xs font-bold uppercase tracking-wider text-rose-muted sm:col-span-3">Style</p>
          {(
            [
              ["background", "Background"],
              ["background2", "Gradient"],
              ["accent", "Accent"],
              ["textColor", "Text"],
              ["borderColor", "Border"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-xs text-rose-deep">
              <input type="color" value={design.style[k]} onChange={(e) => patchStyle({ [k]: e.target.value })} className="h-8 w-10 cursor-pointer rounded border border-white/70 bg-transparent" data-testid={`collage-color-${k}`} />
              {label}
            </label>
          ))}
          <div className="col-span-2 sm:col-span-1">
            <Select value={design.style.frameStyle} onValueChange={(v) => patchStyle({ frameStyle: v as FrameStyle })}>
              <SelectTrigger size="sm" className="w-full bg-white/80" data-testid="collage-frame-select">
                <SelectValue>{(v) => FRAME_LABELS[v as FrameStyle]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(FRAME_LABELS) as FrameStyle[]).map((f) => (
                  <SelectItem key={f} value={f}>{FRAME_LABELS[f]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Select value={design.style.font} onValueChange={(v) => patchStyle({ font: v as FontKey })}>
              <SelectTrigger size="sm" className="w-full bg-white/80" data-testid="collage-font-select">
                <SelectValue>{(v) => FONTS[v as FontKey].label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(FONTS) as FontKey[]).map((f) => (
                  <SelectItem key={f} value={f}>{FONTS[f].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            {slider("Photo spacing", design.style.spacing, 0, 60, 1, (v) => patchStyle({ spacing: v }), "collage-spacing-slider")}
          </div>
          <label className="flex items-center gap-2 text-xs text-rose-deep">
            <input type="checkbox" checked={design.style.grain} onChange={(e) => patchStyle({ grain: e.target.checked })} className="accent-[#E64980]" data-testid="collage-grain-toggle" />
            Film grain
          </label>
          <label className="flex items-center gap-2 text-xs text-rose-deep">
            <input type="checkbox" checked={design.style.grayscale} onChange={(e) => patchStyle({ grayscale: e.target.checked })} className="accent-[#E64980]" data-testid="collage-bw-toggle" />
            Black & white
          </label>
        </div>
      </div>

      {/* photo picker */}
      <Dialog open={pickerFor != null} onOpenChange={(o) => !o && setPickerFor(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Choose a photo for slot {(pickerFor ?? 0) + 1}</DialogTitle>
          </DialogHeader>
          {photos.length === 0 ? (
            <p className="text-sm text-rose-muted">Upload some date photos first ♡</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" data-testid="collage-photo-picker">
              {photos.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    if (pickerFor != null) patchSlot(pickerFor, { photoId: p.id, zoom: 1, offsetX: 0, offsetY: 0 });
                    setPickerFor(null);
                    playSfx("click");
                  }}
                  className="relative aspect-square overflow-hidden rounded-xl border-2 border-transparent transition hover:border-heart"
                  data-testid={`collage-pick-photo-${p.id}`}
                >
                  <img src={p.url} alt={p.caption || "photo"} className="h-full w-full object-cover" loading="lazy" />
                  {p.favorite && <span className="absolute right-1 top-1 rounded-full bg-white/90 px-1 text-[10px] text-heart">♥</span>}
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
