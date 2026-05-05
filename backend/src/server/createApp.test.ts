import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import request from 'supertest'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { createApp } from './createApp.js'

describe('createApp', () => {
  let dataDir: string
  let settingsPath: string

  async function setup() {
    const base = await mkdtemp(join(tmpdir(), 'photo-frame-'))
    dataDir = join(base, 'data')
    settingsPath = join(base, 'settings.json')
    await mkdir(dataDir, { recursive: true })
    await writeFile(join(dataDir, 'a.jpg'), Buffer.from('fake'))
    return createApp({ dataDir, settingsPath })
  }

  it('lists images', async () => {
    const app = await setup()
    const res = await request(app).get('/api/images')
    expect(res.status).toBe(200)
    expect(res.body.images).toHaveLength(1)
    expect(res.body.images[0].filename).toBe('a.jpg')
  })

  it('returns default settings when file missing', async () => {
    const app = await setup()
    const res = await request(app).get('/api/settings')
    expect(res.status).toBe(200)
    expect(res.body.settings.photoIntervalSeconds).toBeGreaterThan(0)
  })

  it('persists settings', async () => {
    const app = await setup()
    const put = await request(app).put('/api/settings').send({
      photoIntervalSeconds: 3,
      transitionDurationMs: 200,
      transition: 'slide',
    })
    expect(put.status).toBe(200)
    expect(put.body.settings.photoIntervalSeconds).toBe(3)
    const get = await request(app).get('/api/settings')
    expect(get.body.settings.transition).toBe('slide')
  })

  it('uploads an image', async () => {
    const app = await setup()
    const src = join(dirname(dataDir), 'upload-me.png')
    await writeFile(src, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    const res = await request(app).post('/api/upload').attach('file', src)
    expect(res.status).toBe(201)
    expect(res.body.image.filename).toBe('upload-me.png')
    const list = await request(app).get('/api/images')
    const names = list.body.images.map((i: { filename: string }) => i.filename)
    expect(names).toContain('upload-me.png')
  })

  it('deletes an image', async () => {
    const app = await setup()
    const del = await request(app).delete(`/api/images/${encodeURIComponent('a.jpg')}`)
    expect(del.status).toBe(204)
    const list = await request(app).get('/api/images')
    expect(list.body.images).toHaveLength(0)
  })

  it('returns 404 when deleting a missing image', async () => {
    const app = await setup()
    const del = await request(app).delete(`/api/images/${encodeURIComponent('nope.jpg')}`)
    expect(del.status).toBe(404)
  })

  it('returns 400 for invalid delete target', async () => {
    const app = await setup()
    const del = await request(app).delete('/api/images/not-an-image.txt')
    expect(del.status).toBe(400)
  })

  it('exports library as zip', async () => {
    const app = await setup()
    const res = await request(app).get('/api/images/export.zip').responseType('arraybuffer')
    expect(res.status).toBe(200)
    expect(String(res.headers['content-type'] ?? '')).toMatch(/zip/)
    const buf = Buffer.from(res.body as ArrayBuffer)
    expect(buf.subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]))
  })

  it('rotates a jpeg in place', async () => {
    const app = await setup()
    await sharp({
      create: { width: 40, height: 10, channels: 3, background: { r: 10, g: 20, b: 200 } },
    })
      .jpeg()
      .toFile(join(dataDir, 'wide.jpg'))
    const metaBefore = await sharp(join(dataDir, 'wide.jpg')).metadata()
    expect(metaBefore.width).toBe(40)
    expect(metaBefore.height).toBe(10)
    const r = await request(app).post('/api/images/wide.jpg/rotate').send({ direction: 'cw' })
    expect(r.status).toBe(200)
    expect(r.body.image.filename).toBe('wide.jpg')
    const metaAfter = await sharp(join(dataDir, 'wide.jpg')).metadata()
    expect(metaAfter.width).toBe(10)
    expect(metaAfter.height).toBe(40)
  })

  it('returns 400 when rotate direction is missing', async () => {
    const app = await setup()
    await sharp({ create: { width: 4, height: 4, channels: 3, background: 'red' } })
      .jpeg()
      .toFile(join(dataDir, 'tiny.jpg'))
    const r = await request(app).post('/api/images/tiny.jpg/rotate').send({})
    expect(r.status).toBe(400)
  })

  it('returns 415 when rotating svg', async () => {
    const app = await setup()
    await writeFile(join(dataDir, 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')
    const r = await request(app).post('/api/images/icon.svg/rotate').send({ direction: 'cw' })
    expect(r.status).toBe(415)
  })
})
