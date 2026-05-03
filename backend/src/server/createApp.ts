import cors from 'cors'
import express from 'express'
import multer from 'multer'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { normalizeFrameSettings } from '../lib/frameSettings.js'
import { defaultDataDir, defaultSettingsPath } from './paths.js'
import { shuffleArray } from '../lib/shuffle.js'
import { deleteImageFile } from './deleteImage.js'
import { listImagesInDataDir, safeDataFilename } from './listImages.js'
import { readSettings, writeSettings } from './settingsStore.js'

export interface CreateAppOptions {
  dataDir?: string
  settingsPath?: string
  /** When set, serve SPA static assets from this directory (production). */
  clientStaticDir?: string
}

export function createApp(options: CreateAppOptions = {}) {
  const dataDir = options.dataDir ?? defaultDataDir()
  const settingsPath = options.settingsPath ?? defaultSettingsPath()
  const app = express()

  app.use(cors())
  app.use(express.json({ limit: '512kb' }))

  app.use(
    '/data',
    express.static(dataDir, {
      fallthrough: false,
      setHeaders(res) {
        res.setHeader('Cache-Control', 'public, max-age=3600')
      },
    }),
  )

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.get('/api/images', async (_req, res, next) => {
    try {
      await mkdir(dataDir, { recursive: true })
      const images = shuffleArray(await listImagesInDataDir(dataDir))
      res.json({ images })
    } catch (e) {
      next(e)
    }
  })

  app.delete('/api/images/:filename', async (req, res, next) => {
    try {
      const param = req.params.filename ?? ''
      const result = await deleteImageFile(dataDir, param)
      if (result === 'not_found') {
        res.status(404).json({ error: 'Not found' })
        return
      }
      res.status(204).send()
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      if (msg === 'Invalid filename' || msg === 'Invalid path') {
        res.status(400).json({ error: msg })
        return
      }
      next(e)
    }
  })

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      void mkdir(dataDir, { recursive: true }).then(
        () => cb(null, dataDir),
        (err: Error) => cb(err, ''),
      )
    },
    filename: (_req, file, cb) => {
      const safe = safeDataFilename(file.originalname)
      if (!safe) {
        cb(new Error('Invalid filename or unsupported image type'), '')
        return
      }
      cb(null, safe)
    },
  })

  const upload = multer({
    storage,
    limits: { fileSize: 40 * 1024 * 1024 },
  })

  app.post('/api/upload', upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Missing file field "file"' })
        return
      }
      const filename = req.file.filename
      const images = await listImagesInDataDir(dataDir)
      const row = images.find((i) => i.filename === filename)
      res.status(201).json({ image: row ?? { filename, url: `/data/${encodeURIComponent(filename)}` } })
    } catch (e) {
      next(e)
    }
  })

  app.get('/api/settings', async (_req, res, next) => {
    try {
      const settings = await readSettings(settingsPath)
      res.json({ settings })
    } catch (e) {
      next(e)
    }
  })

  app.put('/api/settings', async (req, res, next) => {
    try {
      const body = req.body as unknown
      const merged = normalizeFrameSettings(
        typeof body === 'object' && body !== null ? { ...(body as object) } : {},
      )
      await mkdir(dirname(settingsPath), { recursive: true })
      await writeSettings(settingsPath, merged)
      res.json({ settings: merged })
    } catch (e) {
      next(e)
    }
  })

  if (options.clientStaticDir) {
    const clientDir = options.clientStaticDir
    app.use(express.static(clientDir, { index: false }))
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/data')) {
        res.status(404).json({ error: 'Not found' })
        return
      }
      res.sendFile(join(clientDir, 'index.html'), (err) => {
        if (err) next(err)
      })
    })
  }

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err)
      const message = err instanceof Error ? err.message : 'Server error'
      const status = message.includes('Invalid filename') ? 400 : 500
      res.status(status).json({ error: message })
    },
  )

  return app
}

export function getDefaultListenPort(): number {
  const raw = process.env.PHOTO_FRAME_PORT
  if (raw) {
    const n = Number.parseInt(raw, 10)
    if (Number.isFinite(n) && n > 0) return n
  }
  return 3001
}

/** When set (e.g. `0.0.0.0` on a Raspberry Pi), binds the HTTP server to that host. */
export function getDefaultListenHost(): string | undefined {
  const h = process.env.PHOTO_FRAME_HOST?.trim()
  return h || undefined
}

export function defaultClientStaticDir(): string | undefined {
  const fromEnv = process.env.PHOTO_FRAME_CLIENT_DIR?.trim()
  if (fromEnv) return fromEnv
  return join(process.cwd(), 'dist', 'client')
}
