# Jones Family Photo Frame — backend architecture

## Layout

- **`../data/`** (repository root): image library. Any normal image extension listed in `src/server/imageExtensions.ts` is picked up. You can add files on disk or use **POST `/api/upload`** from the Vue app.
- **`settings.json`** (next to this `package.json`): slideshow timing and transition preferences. Created automatically when you save from the Settings page or **PUT `/api/settings`**.

## Processes

- **Development:** `npm run dev` runs the Express API (default port **3001**, or `PHOTO_FRAME_PORT` from `backend/.env`) and Vite on **5173**. Vite reads the same `.env` and proxies `/api` and `/data` to that port.
- **Production:** `npm run build` builds the Vue client into `dist/client` and compiles the API to `dist/`. `npm start` runs `node dist/server/index.js`, which loads `backend/.env` if present, then serves APIs, static files under `/data`, and the built SPA.

Always run dev and production Node commands with **`backend/` as the current working directory** so `.env`, `settings.json`, and relative paths resolve as expected.

Copy **`backend/.env.example`** to **`backend/.env`** on your Mac or Raspberry Pi and tune values there.

## Environment variables

| Variable | Purpose |
|----------|---------|
| `PHOTO_FRAME_DATA_DIR` | Image directory. Absolute path, or relative to **`backend/`** (e.g. `./data` → `backend/data`). If unset, defaults to `<repo>/data` (parent of `backend/`). |
| `PHOTO_FRAME_DATA` | Legacy alias for a data path; used only if `PHOTO_FRAME_DATA_DIR` is unset. Same absolute/relative rules as above. |
| `PHOTO_FRAME_HOST` | HTTP bind address (e.g. `0.0.0.0` on a Pi so the LAN can connect). If unset, Node’s default applies (typically reachable on localhost during dev). |
| `PHOTO_FRAME_PORT` | API listen port (default: `3001`). |
| `PHOTO_FRAME_CLIENT_DIR` | Override path to built client static files (default: `dist/client` under `backend/`). |

## API summary

- `GET /api/health` — liveness.
- `GET /api/images` — JSON list of `{ filename, url }` for slideshow and library. Order is **random on every request** (Fisher–Yates shuffle) so the grid and slideshow see a fresh order each load.
- `GET /api/images/export.zip` — Streams a ZIP of every image in the library (same extensions as the folder listing). Empty library yields an empty ZIP.
- `POST /api/images/:filename/rotate` — JSON body `{ "direction": "cw" | "ccw" }` (aliases `clockwise` / `counterclockwise`). Rotates the file **in place** on disk (JPEG/PNG/WebP and other formats **sharp** supports; **SVG** returns **415**). Responds **200** with `{ ok, image: { filename, url } }`, **404** if missing, **400** if the name is invalid.
- `DELETE /api/images/:filename` — Remove one file from the data directory (`filename` is URL-encoded). Responds **204** on success, **404** if the file is not there, **400** for invalid or non-image names.
- `POST /api/upload` — multipart field **`file`**; saves into the data directory using the original filename (sanitized).
- `GET /api/settings` / `PUT /api/settings` — JSON body matches `FrameSettings` in `src/lib/frameSettings.ts`. Clients that use the bundled Vue **`saveSettings`** helper also broadcast to other same-origin tabs; the slideshow still **polls** `GET /api/settings` every **30s** so other devices see updates without that channel.

## Vue routes

- `/` — library grid and upload (per-photo **rotate** controls, **Download all (ZIP)**). The grid **refetches** the image list every 30 seconds and when the tab becomes visible again, so photos added on disk or from another browser session appear without a manual reload.
- `/settings` — transition style, transition duration, photo interval.
- `/slideshow` — fullscreen sequence for the Raspberry Pi browser (no app chrome). Uses the same **30s poll** and **visibility refetch** for the library list so new uploads are picked up while the frame runs; the current photo is preserved when possible even though each `GET /api/images` response is shuffled. After a successful **`uploadImage` / `deleteImage`** in another same-origin tab, a **`BroadcastChannel`** ping triggers an immediate library refetch on the slideshow (debounced so multi-file uploads coalesce to one refetch). The client **advances in list order** but **reshuffles the whole deck after each full pass** (and picks a random starting slide on load) so the sequence does not repeat the same permutation every cycle. **Slideshow settings** (`GET /api/settings`) are refetched on the same **30s timer** and on **tab visibility**, so a save from another **device** (e.g. phone) is picked up within about **30 seconds**. Saving from **Settings in another tab of the same browser** also triggers an immediate refetch via a separate **`BroadcastChannel`** (same mechanism does not apply across different browsers or devices).
