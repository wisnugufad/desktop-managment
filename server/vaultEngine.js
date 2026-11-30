import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'

/**
 * Cross-platform AppConfig directory for bootstrap.json
 * - Linux: ~/.config/desktop-management/bootstrap.json
 * - Windows: %APPDATA%/desktop-management/bootstrap.json
 * - macOS: ~/Library/Application Support/desktop-management/bootstrap.json
 */
export function getBootstrapConfigPath() {
  const platform = process.platform
  let baseConfigDir
  if (platform === 'win32') {
    baseConfigDir = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
  } else if (platform === 'darwin') {
    baseConfigDir = path.join(os.homedir(), 'Library', 'Application Support')
  } else {
    baseConfigDir = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config')
  }
  return path.join(baseConfigDir, 'desktop-management', 'bootstrap.json')
}

export function getDefaultStorageRoot() {
  const platform = process.platform
  if (platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
    return path.join(appData, 'desktop-management', 'vault')
  } else if (platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'desktop-management', 'vault')
  } else {
    const dataHome = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share')
    return path.join(dataHome, 'desktop-management', 'vault')
  }
}

export function readBootstrapConfig(workspaceFallbackDir) {
  const configPath = getBootstrapConfigPath()
  const defaultVault = workspaceFallbackDir
    ? path.join(workspaceFallbackDir, 'vault-data')
    : getDefaultStorageRoot()

  try {
    if (fs.existsSync(configPath)) {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
      if (raw && raw.storage_root) {
        return {
          storage_root: raw.storage_root,
          default_root: defaultVault,
          config_path: configPath,
          auto_start: Boolean(raw.auto_start),
          is_custom: raw.storage_root !== defaultVault
        }
      }
    }
  } catch {
    // Fallback if config dir is outside sandbox or unreadable
  }

  // Fallback local bootstrap inside workspace if OS home is sandboxed
  const localBootstrap = path.join(workspaceFallbackDir || process.cwd(), '.vault-bootstrap.json')
  try {
    if (fs.existsSync(localBootstrap)) {
      const raw = JSON.parse(fs.readFileSync(localBootstrap, 'utf-8'))
      if (raw && raw.storage_root) {
        return {
          storage_root: raw.storage_root,
          default_root: defaultVault,
          config_path: localBootstrap,
          auto_start: Boolean(raw.auto_start),
          is_custom: raw.storage_root !== defaultVault
        }
      }
    }
  } catch {
    // Ignore
  }

  return {
    storage_root: defaultVault,
    default_root: defaultVault,
    config_path: localBootstrap,
    auto_start: false,
    is_custom: false
  }
}

export function writeBootstrapConfig(newConfig, workspaceFallbackDir) {
  const current = readBootstrapConfig(workspaceFallbackDir)
  const merged = {
    storage_root: newConfig.storage_root || current.storage_root,
    auto_start: typeof newConfig.auto_start === 'boolean' ? newConfig.auto_start : current.auto_start,
    updated_at: new Date().toISOString()
  }

  let savedPath = getBootstrapConfigPath()
  try {
    fs.mkdirSync(path.dirname(savedPath), { recursive: true })
    fs.writeFileSync(savedPath, JSON.stringify(merged, null, 2), 'utf-8')
  } catch {
    savedPath = path.join(workspaceFallbackDir || process.cwd(), '.vault-bootstrap.json')
    fs.writeFileSync(savedPath, JSON.stringify(merged, null, 2), 'utf-8')
  }

  // Also keep local workspace mirror so dev & portable builds stay in sync
  const localMirror = path.join(workspaceFallbackDir || process.cwd(), '.vault-bootstrap.json')
  try {
    fs.writeFileSync(localMirror, JSON.stringify(merged, null, 2), 'utf-8')
  } catch {
    // Ignore
  }

  // Manage OS Auto-Start (.desktop on Linux) if toggled
  if (typeof newConfig.auto_start === 'boolean') {
    configureAutoStartOnBoot(newConfig.auto_start, workspaceFallbackDir)
  }

  return readBootstrapConfig(workspaceFallbackDir)
}

export function configureAutoStartOnBoot(enable, workspaceDir) {
  try {
    if (process.platform === 'linux') {
      const autostartDir = path.join(os.homedir(), '.config', 'autostart')
      const desktopFile = path.join(autostartDir, 'desktop-management.desktop')
      if (enable) {
        fs.mkdirSync(autostartDir, { recursive: true })
        const entry = [
          '[Desktop Entry]',
          'Type=Application',
          'Name=Desktop Management Spatial Workspace',
          'Comment=Spatial Retro Room Wall, Calendar & Project Bookshelf',
          `Path=${workspaceDir || process.cwd()}`,
          'Exec=npm run desktop',
          'Terminal=false',
          'X-GNOME-Autostart-enabled=true'
        ].join('\n')
        fs.writeFileSync(desktopFile, entry, 'utf-8')
      } else if (fs.existsSync(desktopFile)) {
        fs.unlinkSync(desktopFile)
      }
    }
  } catch {
    // Ignore if sandboxed
  }
}

export function pickNativeFolderDialog(initialDir) {
  try {
    if (process.platform === 'linux') {
      try {
        const out = execFileSync(
          'zenity',
          ['--file-selection', '--directory', '--title=Select Storage Vault Folder', `--filename=${initialDir}/`],
          { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }
        ).trim()
        if (out) return out
      } catch {
        const out = execFileSync(
          'kdialog',
          ['--getexistingdirectory', initialDir],
          { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }
        ).trim()
        if (out) return out
      }
    } else if (process.platform === 'darwin') {
      const script = `POSIX path of (choose folder with prompt "Select Storage Vault Folder")`
      const out = execFileSync('osascript', ['-e', script], { encoding: 'utf-8' }).trim()
      if (out) return out
    }
  } catch {
    return null
  }
  return null
}

function slugify(text) {
  return String(text || 'untitled')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled'
}

function sha256(content) {
  return crypto.createHash('sha256').update(content, 'utf-8').digest('hex').slice(0, 16)
}

export class HybridVaultEngine {
  constructor(workspaceDir) {
    this.workspaceDir = workspaceDir || process.cwd()
    this.db = null
    this.storageRoot = null
    this.initVault()
  }

  initVault(overrideRoot) {
    const boot = overrideRoot
      ? writeBootstrapConfig({ storage_root: overrideRoot }, this.workspaceDir)
      : readBootstrapConfig(this.workspaceDir)

    let targetRoot = boot.storage_root
    try {
      fs.mkdirSync(path.join(targetRoot, 'notes'), { recursive: true })
      fs.mkdirSync(path.join(targetRoot, 'archive'), { recursive: true })
    } catch {
      targetRoot = path.join(this.workspaceDir, 'vault-data')
      fs.mkdirSync(path.join(targetRoot, 'notes'), { recursive: true })
      fs.mkdirSync(path.join(targetRoot, 'archive'), { recursive: true })
    }

    this.storageRoot = targetRoot
    const dbPath = path.join(this.storageRoot, 'app.db')
    if (this.db) {
      try {
        this.db.close()
      } catch {
        // Ignore
      }
    }

    this.db = new DatabaseSync(dbPath)
    try {
      // On NTFS/fuseblk mounts (e.g. /mnt/d), WAL shared-memory locking can stall; MEMORY/DELETE journal is instant
      this.db.exec('PRAGMA journal_mode = MEMORY;')
      this.db.exec('PRAGMA synchronous = NORMAL;')
    } catch {
      // Ignore pragma errors
    }
    this.db.exec('PRAGMA foreign_keys = ON;')
    this.createTables()
    this.seedInitialDataIfEmpty()
  }

  createTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sticky_notes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        tag TEXT NOT NULL DEFAULT 'General',
        color TEXT NOT NULL DEFAULT '#CEAA7A',
        items_json TEXT NOT NULL DEFAULT '[]',
        linked_book_id TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS agendas (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL DEFAULT '09:00',
        category TEXT NOT NULL DEFAULT 'Meeting',
        color TEXT NOT NULL DEFAULT '#1C477F',
        linked_book_id TEXT,
        notes TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS project_books (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#1C477F',
        status TEXT NOT NULL DEFAULT 'active',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notes_index (
        id TEXT PRIMARY KEY,
        book_id TEXT NOT NULL,
        title TEXT NOT NULL,
        file_name TEXT NOT NULL,
        relative_path TEXT NOT NULL,
        checksum TEXT NOT NULL DEFAULT '',
        linked_todo_ids_json TEXT NOT NULL DEFAULT '[]',
        linked_agenda_ids_json TEXT NOT NULL DEFAULT '[]',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (book_id) REFERENCES project_books(id) ON DELETE CASCADE
      );
    `)
  }

  seedInitialDataIfEmpty() {
    // Clean slate by default: do not seed any dummy notes, agendas, or books on fresh installs
  }

  writeMarkdownPageToDiskAndDb(pageInput) {
    const now = new Date().toISOString()
    const baseFolder = pageInput.status === 'archived' ? 'archive' : 'notes'
    const safeFileName = pageInput.file_name.endsWith('.md')
      ? pageInput.file_name
      : `${slugify(pageInput.file_name)}.md`
    const relativePath = path.posix.join(baseFolder, pageInput.book_slug, safeFileName)
    const fullPath = path.join(this.storageRoot, baseFolder, pageInput.book_slug, safeFileName)

    fs.mkdirSync(path.dirname(fullPath), { recursive: true })
    const content = pageInput.content || `# ${pageInput.title}\n`
    fs.writeFileSync(fullPath, content, 'utf-8')
    const checksum = sha256(content)

    const existing = this.db.prepare('SELECT id FROM notes_index WHERE id = ?').get(pageInput.id)
    if (existing) {
      this.db.prepare(`
        UPDATE notes_index
        SET title = ?, file_name = ?, relative_path = ?, checksum = ?,
            linked_todo_ids_json = ?, linked_agenda_ids_json = ?, updated_at = ?
        WHERE id = ?
      `).run(
        pageInput.title || safeFileName,
        safeFileName,
        relativePath,
        checksum,
        JSON.stringify(pageInput.linked_todos || []),
        JSON.stringify(pageInput.linked_agendas || []),
        now,
        pageInput.id
      )
    } else {
      this.db.prepare(`
        INSERT INTO notes_index (
          id, book_id, title, file_name, relative_path, checksum,
          linked_todo_ids_json, linked_agenda_ids_json, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        pageInput.id,
        pageInput.book_id,
        pageInput.title || safeFileName,
        safeFileName,
        relativePath,
        checksum,
        JSON.stringify(pageInput.linked_todos || []),
        JSON.stringify(pageInput.linked_agendas || []),
        pageInput.sort_order || 0,
        now,
        now
      )
    }
  }

  getFullState() {
    const boot = readBootstrapConfig(this.workspaceDir)
    const stickyNotes = this.db
      .prepare('SELECT * FROM sticky_notes ORDER BY sort_order ASC, created_at ASC')
      .all()
      .map((row) => ({
        ...row,
        items: JSON.parse(row.items_json || '[]')
      }))

    const agendas = this.db
      .prepare('SELECT * FROM agendas ORDER BY date ASC, time ASC')
      .all()

    const projectBooks = this.db
      .prepare('SELECT * FROM project_books ORDER BY sort_order ASC, created_at ASC')
      .all()

    const notesIndex = this.db
      .prepare('SELECT * FROM notes_index ORDER BY sort_order ASC, created_at ASC')
      .all()
      .map((row) => ({
        ...row,
        linked_todos: JSON.parse(row.linked_todo_ids_json || '[]'),
        linked_agendas: JSON.parse(row.linked_agenda_ids_json || '[]')
      }))

    return {
      storageInfo: {
        storage_root: this.storageRoot,
        default_root: boot.default_root,
        config_path: boot.config_path,
        db_path: path.join(this.storageRoot, 'app.db'),
        auto_start: boot.auto_start,
        is_custom: boot.is_custom,
        platform: process.platform
      },
      stickyNotes,
      agendas,
      projectBooks,
      notesIndex
    }
  }

  upsertStickyNote(note) {
    const now = new Date().toISOString()
    const id = note.id || `note-${Date.now()}`
    const exists = this.db.prepare('SELECT id FROM sticky_notes WHERE id = ?').get(id)
    const itemsJson = JSON.stringify(note.items || [])

    if (exists) {
      this.db.prepare(`
        UPDATE sticky_notes
        SET title = ?, tag = ?, color = ?, items_json = ?, linked_book_id = ?, updated_at = ?
        WHERE id = ?
      `).run(
        note.title || 'Untitled Note',
        note.tag || 'General',
        note.color || '#CEAA7A',
        itemsJson,
        note.linked_book_id || null,
        now,
        id
      )
    } else {
      const count = this.db.prepare('SELECT COUNT(*) as c FROM sticky_notes').get().c
      this.db.prepare(`
        INSERT INTO sticky_notes (id, title, tag, color, items_json, linked_book_id, sort_order, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        note.title || 'Untitled Note',
        note.tag || 'General',
        note.color || '#CEAA7A',
        itemsJson,
        note.linked_book_id || null,
        count,
        now,
        now
      )
    }
    return this.getFullState()
  }

  deleteStickyNote(id) {
    this.db.prepare('DELETE FROM sticky_notes WHERE id = ?').run(id)
    return this.getFullState()
  }

  upsertAgenda(agenda) {
    const now = new Date().toISOString()
    const id = agenda.id || `ag-${Date.now()}`
    const exists = this.db.prepare('SELECT id FROM agendas WHERE id = ?').get(id)

    if (exists) {
      this.db.prepare(`
        UPDATE agendas
        SET title = ?, date = ?, time = ?, category = ?, color = ?, linked_book_id = ?, notes = ?, updated_at = ?
        WHERE id = ?
      `).run(
        agenda.title || 'Untitled Event',
        agenda.date,
        agenda.time || '10:00 AM',
        agenda.category || 'Meeting',
        agenda.color || '#1C477F',
        agenda.linked_book_id || null,
        agenda.notes || '',
        now,
        id
      )
    } else {
      this.db.prepare(`
        INSERT INTO agendas (id, title, date, time, category, color, linked_book_id, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        agenda.title || 'Untitled Event',
        agenda.date,
        agenda.time || '10:00 AM',
        agenda.category || 'Meeting',
        agenda.color || '#1C477F',
        agenda.linked_book_id || null,
        agenda.notes || '',
        now,
        now
      )
    }
    return this.getFullState()
  }

  deleteAgenda(id) {
    this.db.prepare('DELETE FROM agendas WHERE id = ?').run(id)
    return this.getFullState()
  }

  upsertProjectBook(book) {
    const now = new Date().toISOString()
    const id = book.id || `book-${Date.now()}`
    const existing = this.db.prepare('SELECT * FROM project_books WHERE id = ?').get(id)
    const slug = existing ? existing.slug : slugify(book.title)
    const status = book.status || (existing ? existing.status : 'active')

    if (existing) {
      this.db.prepare(`
        UPDATE project_books
        SET title = ?, description = ?, color = ?, status = ?, updated_at = ?
        WHERE id = ?
      `).run(
        book.title || existing.title,
        book.description ?? existing.description,
        book.color || existing.color,
        status,
        now,
        id
      )
    } else {
      const count = this.db.prepare('SELECT COUNT(*) as c FROM project_books').get().c
      this.db.prepare(`
        INSERT INTO project_books (id, title, slug, description, color, status, sort_order, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        book.title || 'New Project',
        slug,
        book.description || '',
        book.color || '#1C477F',
        status,
        count,
        now,
        now
      )

      // Automatically create initial 01-overview.md page for the new book
      this.writeMarkdownPageToDiskAndDb({
        id: `page-${id}-1`,
        book_id: id,
        book_slug: slug,
        title: '01-overview.md',
        file_name: '01-overview.md',
        linked_todos: [],
        linked_agendas: [],
        content: [
          `# ${book.title || 'New Project'} — Overview`,
          '',
          `> ${book.description || 'Project documentation and markdown notes.'}`,
          '',
          '## Tasks & Notes',
          '- [ ] Define project scope and milestones',
          '- [ ] Link sticky notes and calendar meetings'
        ].join('\n')
      })
    }
    return this.getFullState()
  }

  reorderProjectBooks(orderedIds) {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return this.getFullState()
    }
    const now = new Date().toISOString()
    const stmt = this.db.prepare('UPDATE project_books SET sort_order = ?, updated_at = ? WHERE id = ?')
    orderedIds.forEach((bookId, index) => {
      stmt.run(index, now, bookId)
    })
    return this.getFullState()
  }

  archiveOrDeleteProjectBook(id, mode = 'archive') {
    const book = this.db.prepare('SELECT * FROM project_books WHERE id = ?').get(id)
    if (!book) return this.getFullState()

    if (mode === 'archive') {
      const nextStatus = book.status === 'archived' ? 'active' : 'archived'
      this.db.prepare('UPDATE project_books SET status = ?, updated_at = ? WHERE id = ?').run(
        nextStatus,
        new Date().toISOString(),
        id
      )
    } else if (mode === 'delete') {
      // Remove physical markdown folder
      const notesDir = path.join(this.storageRoot, 'notes', book.slug)
      const archiveDir = path.join(this.storageRoot, 'archive', book.slug)
      try {
        if (fs.existsSync(notesDir)) fs.rmSync(notesDir, { recursive: true, force: true })
        if (fs.existsSync(archiveDir)) fs.rmSync(archiveDir, { recursive: true, force: true })
      } catch {
        // Ignore
      }
      this.db.prepare('DELETE FROM notes_index WHERE book_id = ?').run(id)
      this.db.prepare('DELETE FROM project_books WHERE id = ?').run(id)
    }

    return this.getFullState()
  }

  getBookPagesWithContent(bookId) {
    const book = this.db.prepare('SELECT * FROM project_books WHERE id = ?').get(bookId)
    if (!book) return { book: null, pages: [] }

    const pages = this.db
      .prepare('SELECT * FROM notes_index WHERE book_id = ? ORDER BY sort_order ASC, created_at ASC')
      .all(bookId)
      .map((row) => {
        const fullPath = path.join(this.storageRoot, row.relative_path)
        let content = ''
        try {
          if (fs.existsSync(fullPath)) {
            content = fs.readFileSync(fullPath, 'utf-8')
          } else {
            content = `# ${row.title}\n`
            fs.mkdirSync(path.dirname(fullPath), { recursive: true })
            fs.writeFileSync(fullPath, content, 'utf-8')
          }
        } catch {
          content = `# ${row.title}\n`
        }
        return {
          ...row,
          content,
          linked_todos: JSON.parse(row.linked_todo_ids_json || '[]'),
          linked_agendas: JSON.parse(row.linked_agenda_ids_json || '[]')
        }
      })

    return { book, pages }
  }

  saveMarkdownPage(payload) {
    const book = this.db.prepare('SELECT * FROM project_books WHERE id = ?').get(payload.book_id)
    if (!book) throw new Error('Project Book not found')

    const pageId = payload.id || `page-${Date.now()}`
    const existing = this.db.prepare('SELECT * FROM notes_index WHERE id = ?').get(pageId)
    const rawName = payload.file_name || payload.title || 'new-page.md'
    const cleanFileName = rawName.endsWith('.md') ? rawName : `${slugify(rawName)}.md`

    // If renamed, delete old physical file
    if (existing && existing.file_name !== cleanFileName) {
      const oldFullPath = path.join(this.storageRoot, existing.relative_path)
      try {
        if (fs.existsSync(oldFullPath)) fs.unlinkSync(oldFullPath)
      } catch {
        // Ignore
      }
    }

    this.writeMarkdownPageToDiskAndDb({
      id: pageId,
      book_id: book.id,
      book_slug: book.slug,
      title: cleanFileName,
      file_name: cleanFileName,
      content: payload.content,
      linked_todos: payload.linked_todos || (existing ? JSON.parse(existing.linked_todo_ids_json || '[]') : []),
      linked_agendas: payload.linked_agendas || (existing ? JSON.parse(existing.linked_agenda_ids_json || '[]') : []),
      sort_order: existing ? existing.sort_order : 99
    })

    return {
      state: this.getFullState(),
      bookData: this.getBookPagesWithContent(book.id)
    }
  }

  deleteMarkdownPage(pageId) {
    const existing = this.db.prepare('SELECT * FROM notes_index WHERE id = ?').get(pageId)
    if (!existing) return { state: this.getFullState(), bookData: null }

    const fullPath = path.join(this.storageRoot, existing.relative_path)
    try {
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath)
    } catch {
      // Ignore
    }
    this.db.prepare('DELETE FROM notes_index WHERE id = ?').run(pageId)
    return {
      state: this.getFullState(),
      bookData: this.getBookPagesWithContent(existing.book_id)
    }
  }

  updateStorageVaultSettings({ storage_root, auto_start, copy_existing = true }) {
    const oldRoot = this.storageRoot
    if (storage_root && storage_root !== oldRoot) {
      fs.mkdirSync(storage_root, { recursive: true })
      if (copy_existing && oldRoot && fs.existsSync(oldRoot)) {
        try {
          fs.cpSync(oldRoot, storage_root, { recursive: true, force: false })
        } catch {
          // Ignore copy errors if destination already has files
        }
      }
      this.initVault(storage_root)
    }
    if (typeof auto_start === 'boolean') {
      writeBootstrapConfig({ auto_start }, this.workspaceDir)
    }
    return this.getFullState()
  }
}
