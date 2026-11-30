import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { HybridVaultEngine, pickNativeFolderDialog, getDefaultStorageRoot } from './vaultEngine.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(__dirname, '..')
const distDir = path.join(workspaceRoot, 'dist')

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

export function startStandaloneServer({ port = 5173, host = '127.0.0.1', defaultVaultDir = null } = {}) {
  const vault = new HybridVaultEngine(defaultVaultDir || workspaceRoot)

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://${host}:${port}`)
    const route = decodeURIComponent(urlObj.pathname)
    const method = req.method || 'GET'

    // 1. Handle /api/vault/* endpoints (SQLite3 + Local Markdown Vault)
    if (route.startsWith('/api/vault')) {
      try {
        if (method === 'GET' && route === '/api/vault/asset') {
          const rawPath = urlObj.searchParams.get('path') || ''
          const bookSlug = urlObj.searchParams.get('book') || ''
          const cleanRel = rawPath.replace(/^(\.\/|\.\.\/)+/, '').replace(/^\/+/, '')

          const candidates = [
            bookSlug ? path.join(vault.storageRoot, 'notes', bookSlug, cleanRel) : null,
            path.join(vault.storageRoot, cleanRel),
            path.join(workspaceRoot, cleanRel),
            cleanRel.startsWith('images/')
              ? path.join(workspaceRoot, 'assets', cleanRel.slice('images/'.length))
              : null,
            path.join(workspaceRoot, 'assets', path.basename(cleanRel))
          ].filter(Boolean)

          for (const candidate of candidates) {
            if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
              const ext = path.extname(candidate).toLowerCase()
              res.statusCode = 200
              res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
              res.setHeader('Cache-Control', 'no-cache')
              return fs.createReadStream(candidate).pipe(res)
            }
          }
          return sendJson(res, 404, { error: `Image not found: ${rawPath}` })
        }

        if (method === 'GET' && route === '/api/vault/state') {
          return sendJson(res, 200, vault.getFullState())
        }

        if (method === 'POST' && route === '/api/vault/sticky-notes') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, vault.upsertStickyNote(body))
        }

        if (method === 'DELETE' && route === '/api/vault/sticky-notes') {
          const id = urlObj.searchParams.get('id')
          return sendJson(res, 200, vault.deleteStickyNote(id))
        }

        if (method === 'POST' && route === '/api/vault/agendas') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, vault.upsertAgenda(body))
        }

        if (method === 'DELETE' && route === '/api/vault/agendas') {
          const id = urlObj.searchParams.get('id')
          return sendJson(res, 200, vault.deleteAgenda(id))
        }

        if (method === 'POST' && route === '/api/vault/books') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, vault.upsertProjectBook(body))
        }

        if (method === 'POST' && route === '/api/vault/books/reorder') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, vault.reorderProjectBooks(body.orderedIds))
        }

        if (method === 'DELETE' && route === '/api/vault/books') {
          const id = urlObj.searchParams.get('id')
          const mode = urlObj.searchParams.get('mode') || 'archive'
          return sendJson(res, 200, vault.archiveOrDeleteProjectBook(id, mode))
        }

        if (method === 'GET' && route === '/api/vault/book-pages') {
          const bookId = urlObj.searchParams.get('bookId')
          return sendJson(res, 200, vault.getBookPagesWithContent(bookId))
        }

        if (method === 'POST' && route === '/api/vault/book-pages') {
          const body = await readJsonBody(req)
          return sendJson(res, 200, vault.saveMarkdownPage(body))
        }

        if (method === 'DELETE' && route === '/api/vault/book-pages') {
          const id = urlObj.searchParams.get('id')
          return sendJson(res, 200, vault.deleteMarkdownPage(id))
        }

        if (method === 'POST' && route === '/api/vault/settings') {
          const body = await readJsonBody(req)
          if (body.reset_default) {
            body.storage_root = path.join(defaultVaultDir || workspaceRoot, 'vault-data')
          } else if (body.use_os_appdata) {
            body.storage_root = getDefaultStorageRoot()
          }
          return sendJson(res, 200, vault.updateStorageVaultSettings(body))
        }

        if (method === 'POST' && route === '/api/vault/pick-folder') {
          const current = vault.storageRoot || workspaceRoot
          const picked = pickNativeFolderDialog(current)
          return sendJson(res, 200, { picked_path: picked })
        }

        return sendJson(res, 404, { error: 'Not found' })
      } catch (err) {
        return sendJson(res, 500, { error: err.message || 'Vault server error' })
      }
    }

    // 2. Serve Static Built Web Files from dist/
    let filePath = path.join(distDir, route === '/' ? 'index.html' : route)
    if (!filePath.startsWith(distDir)) {
      res.statusCode = 403
      return res.end('Forbidden')
    }

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distDir, 'index.html')
    }

    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase()
      res.statusCode = 200
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
      return fs.createReadStream(filePath).pipe(res)
    }

    res.statusCode = 404
    res.end('dist/ build not found. Run "npm run build:web" first.')
  })

  return new Promise((resolve) => {
    server.listen(port, host, () => {
      const address = server.address()
      const actualPort = typeof address === 'object' && address ? address.port : port
      const url = `http://${host}:${actualPort}`
      console.log(`➜ Desktop Management Standalone Server ready at: ${url}`)
      resolve({ server, url, port: actualPort })
    })
  })
}

// Run directly if invoked via `node server/standaloneServer.js`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 5173)
  const host = process.env.HOST || '127.0.0.1'
  startStandaloneServer({ port, host })
}
