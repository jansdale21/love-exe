import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Heart, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { Photo, Uploader } from "@/lib/photos";
import { errorMessage, useDeletePhoto, useReorderPhotos, useUpdatePhoto, useUploadPhoto } from "@/lib/photos";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const MAX_FILES = 30;

function CaptionInput({ photo }: { photo: Photo }) {
  const update = useUpdatePhoto();
  const [value, setValue] = useState(photo.caption);
  const commit = () => {
    if (value.trim() === photo.caption) return;
    update.mutate({ id: photo.id, caption: value }, { onError: (e) => toast.error(errorMessage(e)) });
  };
  return (
    <Input
      value={value}
      maxLength={140}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
      placeholder="Add a sweet caption…"
      className="h-8 bg-white/90 text-xs"
      data-testid={`photo-caption-${photo.id}`}
    />
  );
}

export default function PhotoManager({
  photos,
  loading,
  failed,
  onMakeCollage,
}: {
  photos: Photo[];
  loading: boolean;
  failed: boolean;
  onMakeCollage: (ids: string[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploader, setUploader] = useState<Uploader>("Player One");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [filter, setFilter] = useState<"all" | "favorites">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toDelete, setToDelete] = useState<Photo | null>(null);
  const upload = useUploadPhoto();
  const update = useUpdatePhoto();
  const reorder = useReorderPhotos();
  const del = useDeletePhoto();

  const onFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/")).slice(0, MAX_FILES);
    if (files.length === 0) {
      toast.error("Please choose photo files (JPG, PNG, WEBP or GIF).");
      return;
    }
    if (list.length > MAX_FILES) toast(`Uploading the first ${MAX_FILES} photos ♡`);
    setProgress({ done: 0, total: files.length });
    let ok = 0;
    for (const file of files) {
      try {
        await upload.mutateAsync({ file, uploadedBy: uploader });
        ok += 1;
      } catch (e) {
        toast.error(`${file.name}: ${errorMessage(e, "upload failed")}`);
      }
      setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    setProgress(null);
    if (fileRef.current) fileRef.current.value = "";
    if (ok > 0) {
      playSfx("celebrate");
      toast.success(`${ok} photo${ok > 1 ? "s" : ""} added to Our Date Memories ♡`);
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= photos.length) return;
    const ids = photos.map((p) => p.id);
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    reorder.mutate(ids, { onError: (e) => toast.error(errorMessage(e)) });
  };

  const toggleSelect = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const visible = filter === "favorites" ? photos.filter((p) => p.favorite) : photos;
  const uploading = progress != null;

  return (
    <div data-testid="photo-manager">
      {/* uploader */}
      <div className="glass-card flex flex-col items-center gap-3 p-5 text-center sm:flex-row sm:text-left">
        <div className="flex-1">
          <p className="font-heading text-lg font-extrabold text-rose-deep">Add photos from our date</p>
          <p className="text-xs text-rose-muted">Pick as many as you like.</p>
          <div className="mt-2 flex justify-center gap-1.5 sm:justify-start">
            {(["Player One", "Player Two"] as Uploader[]).map((u) => (
              <button
                key={u}
                onClick={() => setUploader(u)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${uploader === u ? "bg-heart text-white" : "border border-white/70 bg-white/70 text-rose-deep"}`}
                data-testid={`uploader-${u === "Player One" ? "p1" : "p2"}`}
                aria-pressed={uploader === u}
              >
                Uploading as {u}
              </button>
            ))}
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => void onFiles(e.target.files)} data-testid="photo-file-input" />
        <Button onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-love rounded-full px-6" data-testid="photo-upload-button">
          {uploading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Upload className="mr-1.5 h-4 w-4" />}
          {uploading ? `Uploading ${progress.done}/${progress.total}…` : "Upload Photos"}
        </Button>
      </div>

      {/* toolbar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(["all", "favorites"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${filter === f ? "bg-heart text-white" : "border border-white/70 bg-white/70 text-rose-deep"}`}
              data-testid={`photo-filter-${f}`}
            >
              {f === "all" ? `All (${photos.length})` : `Favorites (${photos.filter((p) => p.favorite).length})`}
            </button>
          ))}
        </div>
        {selected.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-rose-muted" data-testid="photo-selected-count">{selected.size} selected</span>
            <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
            <Button size="sm" className="btn-love rounded-full" onClick={() => onMakeCollage(photos.filter((p) => selected.has(p.id)).map((p) => p.id))} data-testid="photo-make-collage-button">
              Make a collage ♡
            </Button>
          </div>
        )}
      </div>

      {/* grid */}
      {loading ? (
        <p className="mt-8 text-center text-sm text-rose-muted">Loading your memories…</p>
      ) : failed ? (
        <p className="mt-8 text-center text-sm text-rose-muted" data-testid="photo-load-error">Photos can't be reached right now — please try again in a moment.</p>
      ) : visible.length === 0 ? (
        <div className="glass-card mt-6 p-8 text-center" data-testid="photo-empty-state">
          <p className="font-heading text-lg font-extrabold text-rose-deep">{filter === "favorites" ? "No favorites yet" : "No photos yet"}</p>
          <p className="mt-1 text-sm text-rose-muted">{filter === "favorites" ? "Tap the heart on a photo to make it a favorite ♡" : "Upload the first photo from your anniversary date ♡"}</p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" data-testid="photo-grid">
          {visible.map((p) => {
            const idx = photos.findIndex((x) => x.id === p.id);
            return (
              <div key={p.id} className={`glass-card overflow-hidden p-2 ${selected.has(p.id) ? "ring-2 ring-heart" : ""}`} data-testid={`photo-card-${p.id}`}>
                <div className="relative aspect-square overflow-hidden rounded-xl">
                  <img src={p.url} alt={p.caption || p.original_filename || "date photo"} loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 p-1">
                    <Checkbox checked={selected.has(p.id)} onCheckedChange={() => toggleSelect(p.id)} aria-label="Select photo" data-testid={`photo-select-${p.id}`} />
                  </span>
                  <button
                    onClick={() => update.mutate({ id: p.id, favorite: !p.favorite }, { onError: (e) => toast.error(errorMessage(e)) })}
                    className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 transition hover:scale-110"
                    aria-label={p.favorite ? "Remove from favorites" : "Add to favorites"}
                    aria-pressed={p.favorite}
                    data-testid={`photo-favorite-${p.id}`}
                  >
                    <Heart className={`h-4 w-4 ${p.favorite ? "fill-heart text-heart" : "text-rose-muted"}`} />
                  </button>
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/45 px-2 py-0.5 text-[10px] text-white">{p.uploaded_by}</span>
                </div>
                <div className="mt-2">
                  <CaptionInput photo={p} />
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <div className="flex">
                    <Button variant="ghost" size="icon-sm" onClick={() => move(idx, -1)} disabled={idx === 0 || reorder.isPending} aria-label="Move earlier" data-testid={`photo-move-left-${p.id}`}>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => move(idx, 1)} disabled={idx === photos.length - 1 || reorder.isPending} aria-label="Move later" data-testid={`photo-move-right-${p.id}`}>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="icon-sm" className="text-rose-muted hover:text-destructive" onClick={() => setToDelete(p)} aria-label="Delete photo" data-testid={`photo-delete-${p.id}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={toDelete != null} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove this photo?</DialogTitle>
            <DialogDescription>It will disappear from Our Memories and any collage slots using it.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" className="rounded-full">Keep it</Button>} />
            <Button
              variant="destructive"
              className="rounded-full"
              data-testid="photo-delete-confirm"
              onClick={() => {
                if (!toDelete) return;
                const id = toDelete.id;
                setToDelete(null);
                setSelected((s) => {
                  const n = new Set(s);
                  n.delete(id);
                  return n;
                });
                del.mutate(id, { onError: (e) => toast.error(errorMessage(e)) });
              }}
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
