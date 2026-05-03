# photo-frame

A simple photo frame app built with **Vue 3** and **Express**, designed for a **Raspberry Pi** (or any machine): manage images in a local folder, tune transitions from the browser, and run `/slideshow` in kiosk mode.

Repository: [github.com/Andy-Symphony-App/photo-frame](https://github.com/Andy-Symphony-App/photo-frame)

## Layout

| Path | Purpose |
|------|---------|
| `backend/` | Vue app, API server, `package.json`, optional `.env` |
| `data/` | Image library (copy files here or upload from the web UI) |

## Quick start

```bash
cd backend
cp .env.example .env   # optional: set PHOTO_FRAME_DATA_DIR, PHOTO_FRAME_HOST, PHOTO_FRAME_PORT
npm install
npm run dev
```

- UI (dev): [http://127.0.0.1:5173](http://127.0.0.1:5173) — Vite proxies `/api` and `/data` to the API port from `.env` (default `3001`). The dev server listens on all interfaces (`host: true`), so on another phone or PC on the same Wi‑Fi use **`http://<this-computer’s-LAN-IP>:5173`** (e.g. `http://192.168.1.42:5173`). Find the IP on macOS with `ipconfig getifaddr en0` (Wi‑Fi) or in System Settings → Network.

Production on the Pi (from `backend/`):

```bash
npm run build
npm start
```

See **`backend/docs/ARCHITECTURE.md`** for API routes, environment variables, and deployment notes.

## License

GPL-3.0 — see `LICENSE`.
