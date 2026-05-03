import './loadEnv.js'
import { existsSync } from 'node:fs'
import {
  createApp,
  defaultClientStaticDir,
  getDefaultListenHost,
  getDefaultListenPort,
} from './createApp.js'

const clientDir = defaultClientStaticDir()
const app = createApp({
  clientStaticDir: clientDir && existsSync(clientDir) ? clientDir : undefined,
})

const port = getDefaultListenPort()
const host = getDefaultListenHost()
const servingClient = Boolean(clientDir && existsSync(clientDir))

function logStarted() {
  const where =
    host === '0.0.0.0' || host === '::'
      ? `port ${port} (${host} — use this machine’s IP on your LAN)`
      : host
        ? `http://${host}:${port}`
        : `http://127.0.0.1:${port}`
  // eslint-disable-next-line no-console
  console.log(`Photo frame API listening on ${where}`)
  if (!servingClient) {
    // eslint-disable-next-line no-console
    console.log('Client not served: run `npm run dev` (Vite + API) or `npm run build && npm start`.')
  }
}

if (host) {
  app.listen(port, host, logStarted)
} else {
  app.listen(port, logStarted)
}
