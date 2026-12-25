import { motion } from "motion/react";
import PixelHeart from "@/components/PixelHeart";
import type { Photo } from "@/lib/photos";

// A scrollable timeline of the evening: photos ordered by when they were
// taken (falls back to upload time), with captions and little hearts.

function when(p: Photo): Date {
  return new Date(p.taken_at ?? p.created_at);
}

export default function MemoryTimeline({ photos, onAdd }: { photos: Photo[]; onAdd: () => void }) {
  const items = [...photos].sort((a, b) => when(a).getTime() - when(b).getTime());

  if (items.length === 0) {
    return (
      <div className="glass-card mx-auto max-w-md p-8 text-center" data-testid="timeline-empty-state">
        <PixelHeart size={36} glow />
        <p className="mt-3 font-heading text-lg font-extrabold text-rose-deep">Our evening, moment by moment</p>
        <p className="mt-1 text-sm text-rose-muted">Upload photos from your date and they'll line up here in the order they were taken ♡</p>
        <button onClick={onAdd} className="btn-love mt-4 rounded-full px-5 py-2 text-sm" data-testid="timeline-go-upload">
          Add our photos
        </button>
      </div>
    );
  }

  let lastDay = "";
  return (
    <div className="relative mx-auto max-w-3xl pb-6" data-testid="memory-timeline">
      {/* the line */}
      <div className="absolute bottom-0 left-5 top-0 w-[3px] rounded-full bg-rose-pink md:left-1/2 md:-translate-x-1/2" aria-hidden="true" />

      <div className="space-y-8">
        {items.map((p, i) => {
          const t = when(p);
          const day = t.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
          const showDay = day !== lastDay;
          lastDay = day;
          const left = i % 2 === 0;
          return (
            <div key={p.id}>
              {showDay && (
                <div className="relative mb-6 flex md:justify-center">
                  <span className="relative z-10 ml-0 rounded-full border border-white/70 bg-white/85 px-4 py-1.5 font-pixel text-[9px] tracking-wide text-pastel-purple-deep shadow-sm md:ml-0" data-testid="timeline-day">
                    {day.toUpperCase()}
                  </span>
                </div>
              )}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className={`relative flex items-start pl-12 md:pl-0 ${left ? "md:justify-start" : "md:justify-end"}`}
                data-testid={`timeline-item-${i}`}
              >
                {/* heart node */}
                <span className="absolute left-5 top-6 z-10 -translate-x-1/2 md:left-1/2" aria-hidden="true">
                  <span className="anim-heartbeat inline-block" style={{ animationDelay: `${(i % 5) * 0.3}s` }}>
                    <PixelHeart size={22} color={i % 3 === 1 ? "#B197FC" : i % 3 === 2 ? "#74C0FC" : "#E64980"} glow />
                  </span>
                </span>

                <figure className={`w-full rounded-2xl bg-white p-3 shadow-[0_16px_40px_-18px_rgba(120,60,90,.45)] md:w-[calc(50%-2.5rem)] ${left ? "md:-rotate-1" : "md:rotate-1"}`}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-pixel text-[10px] text-heart" data-testid={`timeline-time-${i}`}>
                      {t.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                    </span>
                    <span className="text-[10px] text-rose-muted">{p.uploaded_by}</span>
                  </div>
                  <img src={p.url} alt={p.caption || "date photo"} loading="lazy" className="w-full rounded-xl object-cover" style={{ maxHeight: 420 }} />
                  <figcaption className="mt-2.5 flex items-start gap-1.5 font-letter text-sm italic text-[#6B4A55]">
                    <span className="not-italic text-heart">♡</span>
                    <span data-testid={`timeline-caption-${i}`}>{p.caption || "A little moment of us"}</span>
                  </figcaption>
                </figure>
              </motion.div>
            </div>
          );
        })}
      </div>

      <div className="relative mt-10 flex justify-center">
        <span className="relative z-10 rounded-full bg-white/90 px-4 py-2 font-heading text-sm font-extrabold text-heart shadow">
          …and our story continues ♡
        </span>
      </div>
    </div>
  );
}
