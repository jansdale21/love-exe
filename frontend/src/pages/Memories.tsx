import { useEffect, useMemo, useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PixelHeart from "@/components/PixelHeart";
import FadeIn from "@/components/FadeIn";
import PhotoManager from "@/components/PhotoManager";
import MemoryTimeline from "@/components/MemoryTimeline";
import CollageEditor, { newDesign } from "@/components/CollageEditor";
import { appConfig } from "@/config/appConfig";
import type { Photo } from "@/lib/photos";
import { usePhotos } from "@/lib/photos";
import { collages, useCollages } from "@/lib/collages";
import type { CollageDesign } from "@/collage/templates";
import { fitSlots } from "@/collage/templates";
import { exportCollage, loadImage } from "@/collage/render";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Post-quest reward hub: polaroid gallery, date-photo uploads,
// collage maker (1080×1920 stories) and the on-device Collage Collection.

type Tab = "gallery" | "timeline" | "date" | "collage" | "collection";
const ROTATIONS = ["-2.5deg", "2deg", "-1.5deg", "3deg", "-2deg", "1.5deg"];

interface GalleryItem {
  key: string;
  src: string;
  caption?: string;
}

export default function Memories() {
  const photosQ = usePhotos();
  const photos: Photo[] = useMemo(() => (photosQ.isError ? [] : (photosQ.data ?? [])), [photosQ.data, photosQ.isError]);
  const saved = useCollages();
  const [tab, setTab] = useState<Tab>("gallery");
  const [editing, setEditing] = useState<CollageDesign>(() => newDesign("amalfi", []));
  const [toDelete, setToDelete] = useState<CollageDesign | null>(null);

  // Once photos arrive, auto-fill a still-empty starter collage.
  useEffect(() => {
    if (photos.length === 0) return;
    setEditing((d) =>
      d.slots.every((s) => !s.photoId)
        ? { ...d, slots: fitSlots(d.slots, d.style.layoutId, (photos.some((p) => p.favorite) ? photos.filter((p) => p.favorite) : photos).map((p) => p.id)) }
        : d,
    );
  }, [photos]);

  const favorites = photos.filter((p) => p.favorite);
  const galleryItems: GalleryItem[] = [
    ...appConfig.gallery.photos.map((p, i) => ({ key: `cfg-${i}`, src: p.src, caption: p.caption })),
    ...(favorites.length > 0 ? favorites : photos).map((p) => ({ key: p.id, src: p.url, caption: p.caption })),
  ];

  const startCollage = (ids: string[]) => {
    playSfx("start");
    setEditing(newDesign("amalfi", ids.length ? ids : (favorites.length ? favorites : photos).map((p) => p.id)));
    setTab("collage");
  };

  const downloadSaved = async (d: CollageDesign) => {
    const map = new Map<string, HTMLImageElement>();
    await Promise.all(
      d.slots.map(async (s) => {
        const p = s.photoId ? photos.find((x) => x.id === s.photoId) : undefined;
        if (p && s.photoId) {
          try {
            map.set(s.photoId, await loadImage(p.url));
          } catch {
            /* skip */
          }
        }
      }),
    );
    const blob = await exportCollage(d, map, "image/png");
    if (!blob) return toast.error("Couldn't create the image — please try again.");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `love-exe-${d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <FadeIn className="mx-auto max-w-6xl px-3 pb-28 pt-6 sm:px-6">
      <div className="text-center" data-testid="memories-screen">
        <h1 className="font-pixel text-lg text-heart sm:text-xl" data-testid="memories-title">{appConfig.gallery.title}</h1>
        <p className="mt-2 text-sm text-rose-muted">{appConfig.gallery.subtitle}</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="mt-6">
        <TabsList className="mx-auto mb-6 flex h-auto w-fit max-w-full flex-wrap justify-center">
          <TabsTrigger value="gallery" data-testid="memories-tab-gallery">Our Memories</TabsTrigger>
          <TabsTrigger value="timeline" data-testid="memories-tab-timeline">Timeline</TabsTrigger>
          <TabsTrigger value="date" data-testid="memories-tab-date">Our Date Memories</TabsTrigger>
          <TabsTrigger value="collage" data-testid="memories-tab-collage">Collage Maker</TabsTrigger>
          <TabsTrigger value="collection" data-testid="memories-tab-collection">Collection ({saved.length})</TabsTrigger>
        </TabsList>

        {/* ------------ polaroid gallery ------------ */}
        <TabsContent value="gallery">
          {galleryItems.length === 0 ? (
            <div className="glass-card mx-auto max-w-md p-8 text-center" data-testid="gallery-empty-state">
              <PixelHeart size={40} glow />
              <p className="mt-3 font-heading text-lg font-extrabold text-rose-deep">Our scrapbook is waiting</p>
              <p className="mt-1 text-sm text-rose-muted">Add photos from your date and they'll appear here as little polaroids ♡</p>
              <Button className="btn-love mt-4 rounded-full" onClick={() => setTab("date")} data-testid="gallery-go-upload">
                Add our photos
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3" data-testid="gallery-grid">
              {galleryItems.map((item, i) => (
                <figure
                  key={item.key}
                  className="group relative mx-auto w-full max-w-xs rounded-lg bg-white p-3 pb-4 shadow-[0_16px_40px_-16px_rgba(120,60,90,.45)] transition-transform duration-500 hover:rotate-0 hover:scale-[1.04]"
                  style={{ transform: `rotate(${ROTATIONS[i % ROTATIONS.length]})` }}
                  data-testid={`memory-photo-${i}`}
                >
                  <span className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 rounded-sm bg-pink-300/60 shadow-sm" aria-hidden="true" />
                  <span className="absolute -right-1 top-2" aria-hidden="true">
                    <PixelHeart size={12} color="#E64980" />
                  </span>
                  <img src={item.src} alt={item.caption || `Memory ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-sm object-cover" />
                  {item.caption && <figcaption className="mt-3 text-center font-letter text-sm italic text-[#6B4A55]">{item.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ------------ timeline of the evening ------------ */}
        <TabsContent value="timeline">
          <MemoryTimeline photos={photos} onAdd={() => setTab("date")} />
        </TabsContent>

        {/* ------------ uploads ------------ */}
        <TabsContent value="date">
          <PhotoManager photos={photos} loading={photosQ.isLoading} failed={photosQ.isError} onMakeCollage={startCollage} />
        </TabsContent>

        {/* ------------ collage maker ------------ */}
        <TabsContent value="collage">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-rose-muted">Design an Instagram Story (1080 × 1920) from your date photos.</p>
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => startCollage([])} data-testid="collage-new-button">
              <Plus className="mr-1 h-3.5 w-3.5" /> New collage
            </Button>
          </div>
          {photos.length === 0 && (
            <p className="mb-4 rounded-2xl border border-[#FFD43B]/60 bg-[#FFD43B]/15 px-4 py-2 text-center text-xs text-rose-deep" data-testid="collage-no-photos-hint">
              Upload photos in “Our Date Memories” to fill the frames ♡
            </p>
          )}
          <CollageEditor photos={photos} initial={editing} onChange={setEditing} onSaved={() => setTab("collection")} />
        </TabsContent>

        {/* ------------ collection ------------ */}
        <TabsContent value="collection">
          {saved.length === 0 ? (
            <div className="glass-card mx-auto max-w-md p-8 text-center" data-testid="collection-empty-state">
              <p className="font-heading text-lg font-extrabold text-rose-deep">No saved collages yet</p>
              <p className="mt-1 text-sm text-rose-muted">Collages you save are kept on this device ♡</p>
              <Button className="btn-love mt-4 rounded-full" onClick={() => setTab("collage")}>Open the Collage Maker</Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" data-testid="collection-grid">
              {saved.map((d) => (
                <div key={d.id} className="glass-card p-2" data-testid={`collection-item-${d.id}`}>
                  {d.thumbnail ? (
                    <img src={d.thumbnail} alt={d.name} className="aspect-[9/16] w-full rounded-lg object-cover" />
                  ) : (
                    <div className="aspect-[9/16] w-full rounded-lg bg-white/70" />
                  )}
                  <p className="mt-2 truncate text-xs font-bold text-rose-deep">{d.name}</p>
                  <p className="text-[10px] text-rose-muted">{new Date(d.updatedAt).toLocaleDateString()}</p>
                  <div className="mt-1 flex justify-between">
                    <Button variant="ghost" size="icon-sm" aria-label="Edit collage" onClick={() => { setEditing(d); setTab("collage"); }} data-testid={`collection-edit-${d.id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Download collage" onClick={() => void downloadSaved(d)} data-testid={`collection-download-${d.id}`}>
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Delete collage" className="hover:text-destructive" onClick={() => setToDelete(d)} data-testid={`collection-delete-${d.id}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={toDelete != null} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this collage?</DialogTitle>
            <DialogDescription>Your photos stay safe — only this saved design is removed.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" className="rounded-full">Keep it</Button>} />
            <Button variant="destructive" className="rounded-full" data-testid="collection-delete-confirm" onClick={() => { if (toDelete) collages.remove(toDelete.id); setToDelete(null); }}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FadeIn>
  );
}
