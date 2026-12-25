Love.exe — The 365-Day Quest — SPEC
Romantic anniversary game website (gift from boyfriend to girlfriend "Beh"). Frontend-only experience; no login; all progress in localStorage. Backend only serves the template's /api/ health route (unused by the app).

Central config
frontend/src/config/appConfig.ts — title, nicknames, opening lines, date invitation (date: December 28, 2026; time/location still [Insert …] placeholders; dress code), exact anniversary letter, music file path (/audio/blue-yung-kai.mp3, default volume 0.35), gallery photos (empty → gallery hidden), mission copy. Audio file: owner drops it at frontend/public/audio/blue-yung-kai.mp3 (not present → player shows hint, site fully works).

Routes
/ loading screen (pixel heart fills ~2.3s) → welcome; "Start Quest ♡" (or "Continue Quest ♡" if progress) → /missions; "Music On / Off".
/missions dashboard: profile, progress bar (0–3 states), 3 mission cards, locked envelope (unlock button only at 3/3), reset progress (confirm dialog).
/mission/cube PHYSICAL cube timer only (virtual cube removed): scramble notation, start/stop/record, manual entry, space bar. 5 solves, mean ≤ 25s completes.
/mission/pingpong canvas game vs Love Bot (beginner-friendly: slow bot, late reaction, sloppy aim), first to 5; table-tennis rackets (wood handle, red/black rubber); mouse/touch/W-S/arrows; countdown, pause (P/Esc, tab hidden), restart.
/mission/aim tap the moving Love Bot character 20 times in 15s (bot wanders, dodges on hit, squish + dizzy face + speech bubble); 3-2-1 countdown, Easy/Normal/Hard (bot size/speed), misses/accuracy. Tab hidden mid-run → resets to idle.
/unlock, /invitation — guarded: require all 3 missions, else redirect /missions.
/letter, /celebration — require all 3 + accepted (else /invitation).
/memories — requires all 3 + photos configured.
localStorage keys
loveexe.quest.v1 → {cubeMaster, pingPongChampion, aimTrainer, accepted, unlockSeen} (booleans)
loveexe.cube.solves.v1 → number[] (current solve set, ≤5)
loveexe.music.v1 → {enabled, volume, muted}
loveexe.sfx.v1 → "on" | "off"
Testing shortcut
To reach reward screens without playing: set loveexe.quest.v1 to {"cubeMaster":true,"pingPongChampion":true,"aimTrainer":true} and reload.

Post-quest photo features (added)
Unlocked only at 3/3 (/memories guarded by RequireAllMissions). Tabs:

Our Memories — polaroid gallery: config photos + uploaded favorites (all uploads if no favorites). Empty state links to uploads.
Our Date Memories — multi-photo upload (client-resized to ≤2048px JPEG), "Uploading as Player One/Two", caption (blur/Enter saves), favorite heart, select checkboxes → "Make a collage", move left/right reorder, delete (confirm). Filter All/Favorites.
Collage Maker — 1080×1920 canvas; 11 templates (Italian: Amalfi, Tuscan, La Dolce Vita, Italian Café; Elegant: Minimalist Luxury, Vintage Film & Polaroid, Scrapbook, Beige, B&W, Floral & Lace, Magazine); 7 layouts; per-slot photo pick, up/down rearrange, zoom + X/Y position (also drag on canvas); text: title, initials, date, location, quote, name; colors, frame, font, spacing, grain, B&W. Export PNG/JPG (full 1080×1920), native share when supported.
Collection — saved designs on this device (localStorage loveexe.collages.v1), edit / download / delete.
Backend (backend/routers/photos.py, Emergent Object Storage via backend/storage.py, Mongo photos): GET /api/photos · POST /api/photos (multipart file, uploaded_by) · GET /api/photos/{id}/file · PATCH /api/photos/{id} {caption,favorite} · POST /api/photos/reorder {ids} · DELETE /api/photos/{id} (soft). No auth (user's choice: anyone who finished the quest on a device).

Other: live countdown to dateInvitation.dateISO on /celebration; secret love note (config loveNotes) revealed on each mission victory overlay.

Date day + timeline (added)
lib/dateDay.ts datePhase(now): before / today (dateISO → end of that day) / after. DateCountdown on /celebration shows countdown → "Today's our date ♡" → "a memory we'll keep forever".
DateDaySurprise (mounted in App): full-screen animated overlay on the date day for players with 3/3; appears live when countdown hits zero; dismissed per day (localStorage loveexe.dateday.dismissed).
Memories → Timeline tab: photos sorted by taken_at (file lastModified sent on upload; fallback created_at), grouped by day, time labels, captions, heart nodes.
Photo model gained taken_at: datetime | null (POST /api/photos form field taken_at, ISO; invalid → 422).