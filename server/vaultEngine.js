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
    const countRow = this.db.prepare('SELECT COUNT(*) as c FROM project_books').get()
    if (countRow && countRow.c > 0) {
      return
    }

    const now = new Date().toISOString()

    // 1. Seed Project Books (matching concept mockup in Palette 144)
    const initialBooks = [
      { id: 'book-brand-kit', title: 'Brand Kit', description: 'Visual identity guidelines & retro palette tokens', color: '#1C477F', status: 'active' },
      { id: 'book-strategy', title: 'Strategy', description: 'Q4 product strategy and positioning notes', color: '#7399BD', status: 'active' },
      { id: 'book-marketing', title: 'Marketing', description: 'Launch campaign & content calendar notes', color: '#CEAA7A', status: 'active' },
      { id: 'book-alpha', title: 'Project Alpha', description: 'Core desktop management architecture & SQLite vault', color: '#CEAA7A', status: 'active' },
      { id: 'book-ux-audit', title: 'UX Audit', description: 'Usability heuristics and retro UI ergonomics', color: '#E9E2CE', status: 'active' },
      { id: 'book-design-spec', title: 'Design Spec', description: '3-panel spatial layout & component specs', color: '#6A453B', status: 'active' },
      { id: 'book-roadmap', title: 'Roadmap', description: 'Cross-platform Linux, Windows & macOS release milestones', color: '#1C477F', status: 'active' },
      { id: 'book-tech-notes', title: 'Tech Notes', description: 'Quasar + Vue 3 + SQLite3 + Markdown notes', color: '#CEAA7A', status: 'active' },
      { id: 'book-q4-plan', title: 'Q4 Plan', description: 'End-of-year deliverables and review metrics', color: '#E9E2CE', status: 'active' },
      { id: 'book-design', title: 'Design', description: 'Component wireframes and color contrast rules', color: '#E9E2CE', status: 'active' },
      { id: 'book-visuals', title: 'Visuals', description: 'Retro 2D cel-shaded asset specifications', color: '#7399BD', status: 'active' },
      { id: 'book-research', title: 'Research', description: 'Local-first storage benchmarks & references', color: '#CEAA7A', status: 'active' },
      { id: 'book-beta', title: 'Project Beta', description: 'Secondary workspace automation & workflows', color: '#7399BD', status: 'active' },
      { id: 'book-mobile-app', title: 'Mobile App', description: 'Companion mobile sync exploration', color: '#7399BD', status: 'active' },
      { id: 'book-wireframes', title: 'Wireframes', description: 'Modal dialog & markdown editor flows', color: '#E9E2CE', status: 'active' },
      { id: 'book-launch-plan', title: 'Launch Plan', description: 'Packaging checklist for AppImage, EXE, and DMG', color: '#1C477F', status: 'active' },
      { id: 'book-user-flows', title: 'User Flows', description: 'Onboarding and custom vault selection flow', color: '#7399BD', status: 'active' },
      { id: 'book-analytics', title: 'Analytics', description: 'Local telemetry and productivity insights', color: '#CEAA7A', status: 'active' },
      { id: 'book-gamma', title: 'Project Gamma', description: 'Experimental markdown plugins and exporters', color: '#6A453B', status: 'active' },
      { id: 'book-legacy-v1', title: 'Legacy v1', description: 'Completed initial prototype documentation', color: '#6A453B', status: 'archived' },
      { id: 'book-old-sprint', title: 'Q3 Archive', description: 'Archived Q3 sprint retrospectives', color: '#CEAA7A', status: 'archived' }
    ]

    const insertBook = this.db.prepare(`
      INSERT INTO project_books (id, title, slug, description, color, status, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    initialBooks.forEach((b, idx) => {
      const slug = slugify(b.title)
      insertBook.run(b.id, b.title, slug, b.description, b.color, b.status, idx, now, now)
    })

    // 2. Seed Sticky Notes (Room Wall)
    const initialNotes = [
      {
        id: 'note-1',
        title: 'UI Audit',
        tag: 'Design',
        color: '#CEAA7A',
        linked_book_id: 'book-ux-audit',
        items: [
          { id: 'i-1', text: 'UI Audit', done: true },
          { id: 'i-2', text: 'Wireframes', done: false },
          { id: 'i-3', text: 'Copy Review', done: false }
        ]
      },
      {
        id: 'note-2',
        title: 'API Sync',
        tag: 'Dev',
        color: '#7399BD',
        linked_book_id: 'book-alpha',
        items: [
          { id: 'i-4', text: 'API Sync', done: true },
          { id: 'i-5', text: 'Fix Auth', done: false },
          { id: 'i-6', text: 'Deploy v2', done: false }
        ]
      },
      {
        id: 'note-3',
        title: 'Daily Errands',
        tag: 'Personal',
        color: '#E9E2CE',
        linked_book_id: null,
        items: [
          { id: 'i-7', text: 'Groceries', done: false },
          { id: 'i-8', text: 'Water Plants', done: false },
          { id: 'i-9', text: 'Gym 6pm', done: false }
        ]
      },
      {
        id: 'note-4',
        title: 'Billing & Deck',
        tag: 'Urgent',
        color: '#1C477F',
        linked_book_id: 'book-strategy',
        items: [
          { id: 'i-10', text: 'Send Invoice', done: true },
          { id: 'i-11', text: 'Deck Draft', done: false },
          { id: 'i-12', text: 'Email Team', done: false }
        ]
      },
      {
        id: 'note-5',
        title: 'Trip Prep',
        tag: 'Travel',
        color: '#7399BD',
        linked_book_id: null,
        items: [
          { id: 'i-13', text: 'Book Flight', done: true },
          { id: 'i-14', text: 'Hotel Res', done: false },
          { id: 'i-15', text: 'Itinerary', done: false }
        ]
      },
      {
        id: 'note-6',
        title: 'Deep Work',
        tag: 'Focus',
        color: '#6A453B',
        linked_book_id: 'book-research',
        items: [
          { id: 'i-16', text: 'Read Ch. 4', done: false },
          { id: 'i-17', text: 'Journal', done: false },
          { id: 'i-18', text: 'Meditate', done: false }
        ]
      }
    ]

    const insertNote = this.db.prepare(`
      INSERT INTO sticky_notes (id, title, tag, color, items_json, linked_book_id, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    initialNotes.forEach((n, idx) => {
      insertNote.run(n.id, n.title, n.tag, n.color, JSON.stringify(n.items), n.linked_book_id, idx, now, now)
    })

    // 3. Seed Calendar Agendas (November 2026)
    const initialAgendas = [
      { id: 'ag-1', title: 'Design Sync', date: '2026-11-04', time: '10:00 AM', category: 'Design', color: '#1C477F', linked_book_id: 'book-alpha', notes: 'Sync spatial 3-panel layout & Coolors Palette 144 tokens.' },
      { id: 'ag-2', title: 'Team Standup', date: '2026-11-05', time: '09:30 AM', category: 'Meeting', color: '#1C477F', linked_book_id: 'book-alpha', notes: 'Weekly progress check.' },
      { id: 'ag-3', title: 'Team Standup', date: '2026-11-10', time: '09:30 AM', category: 'Meeting', color: '#CEAA7A', linked_book_id: 'book-beta', notes: 'Sprint sync.' },
      { id: 'ag-4', title: 'Client Call', date: '2026-11-11', time: '11:00 AM', category: 'Client', color: '#7399BD', linked_book_id: 'book-strategy', notes: 'Present desktop management prototype.' },
      { id: 'ag-5', title: 'Sprint Demo', date: '2026-11-13', time: '03:00 PM', category: 'Demo', color: '#1C477F', linked_book_id: 'book-alpha', notes: 'Live demo of SQLite + Markdown vault.' },
      { id: 'ag-6', title: 'Team Standup', date: '2026-11-17', time: '02:00 PM', category: 'Meeting', color: '#CEAA7A', linked_book_id: 'book-alpha', notes: 'Pre-release review.' },
      { id: 'ag-7', title: 'Client Call', date: '2026-11-18', time: '10:00 AM', category: 'Client', color: '#7399BD', linked_book_id: 'book-alpha', notes: 'Review custom color picker & shelf pagination.' },
      { id: 'ag-8', title: 'Team Standup', date: '2026-11-18', time: '02:00 PM', category: 'Meeting', color: '#CEAA7A', linked_book_id: 'book-alpha', notes: 'Daily sync.' },
      { id: 'ag-9', title: 'Deadline', date: '2026-11-19', time: '05:00 PM', category: 'Deadline', color: '#1C477F', linked_book_id: 'book-launch-plan', notes: 'Feature freeze for v1.0.' },
      { id: 'ag-10', title: 'Deadline', date: '2026-11-24', time: '06:00 PM', category: 'Deadline', color: '#6A453B', linked_book_id: 'book-roadmap', notes: 'Cross-platform packaging check.' },
      { id: 'ag-11', title: 'Review', date: '2026-11-26', time: '04:00 PM', category: 'Review', color: '#6A453B', linked_book_id: 'book-ux-audit', notes: 'Final QA review.' },
      { id: 'ag-12', title: 'Sprint Planning', date: '2026-11-30', time: '10:00 AM', category: 'Meeting', color: '#1C477F', linked_book_id: 'book-alpha', notes: 'Plan next milestone & desktop packaging.' },
      { id: 'ag-13', title: 'Design Review', date: '2026-11-30', time: '02:30 PM', category: 'Design', color: '#CEAA7A', linked_book_id: 'book-design-spec', notes: 'Review Today Agenda tray & responsive bookshelf.' }
    ]

    const insertAgenda = this.db.prepare(`
      INSERT INTO agendas (id, title, date, time, category, color, linked_book_id, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    initialAgendas.forEach((a) => {
      insertAgenda.run(a.id, a.title, a.date, a.time, a.category, a.color, a.linked_book_id, a.notes, now, now)
    })

    // 4. Seed Markdown (.md) Files for Project Books & log in SQLite notes_index
    const alphaPages = [
      {
        id: 'page-alpha-1',
        book_id: 'book-alpha',
        book_slug: 'project-alpha',
        title: '01-architecture.md',
        file_name: '01-architecture.md',
        linked_todos: ['note-2'],
        linked_agendas: ['ag-1', 'ag-7'],
        content: [
          '# Project Alpha — Architecture',
          '',
          'Hybrid local-first storage architecture combining **SQLite3 (`app.db`)** for structured metadata/relational indexing and physical **Markdown (`.md`)** files for rich project documentation.',
          '',
          '```python',
          'print("Initialized SQLite index + Local Markdown Vault")',
          '```',
          '',
          '## Implementation Checklist',
          '- [x] Setup SQLite index (`notes_index`, `sticky_notes`, `agendas`, `project_books`)',
          '- [x] Sync sticky note tags & auto-contrast color tokens',
          '- [x] Link November agendas with Project Books'
        ].join('\n')
      },
      {
        id: 'page-alpha-2',
        book_id: 'book-alpha',
        book_slug: 'project-alpha',
        title: '02-api-spec.md',
        file_name: '02-api-spec.md',
        linked_todos: ['note-2'],
        linked_agendas: ['ag-5'],
        content: [
          '# Project Alpha — Local Storage API Spec',
          '',
          'All file paths inside `notes_index` are stored **relative** to the active Vault Folder so your entire workspace can be copied seamlessly between **Linux**, **Windows**, and **macOS**.',
          '',
          '```json',
          '{',
          '  "storage_mode": "hybrid-sqlite-markdown",',
          '  "database": "app.db",',
          '  "vault_folder": "notes/project-alpha/"',
          '}',
          '```',
          '',
          '- [x] Support default OS AppData directory',
          '- [x] Support user-defined Custom Vault Folder'
        ].join('\n')
      },
      {
        id: 'page-alpha-3',
        book_id: 'book-alpha',
        book_slug: 'project-alpha',
        title: '03-meeting-notes.md',
        file_name: '03-meeting-notes.md',
        linked_todos: [],
        linked_agendas: ['ag-1', 'ag-2', 'ag-8'],
        content: [
          '# Project Alpha — Meeting Notes',
          '',
          '## Design Sync (Nov 4, 2026)',
          '- Adopted **Coolors Palette 144** (`#6A453B`, `#CEAA7A`, `#E9E2CE`, `#7399BD`, `#1C477F`).',
          '- Added Custom HEX Color Picker (`q-color`) with automatic luminance text contrast.',
          '- Added Bookshelf status filter (`Active` | `Archived`) and Shelf Pagination (`< Shelf 1 / N >`).'
        ].join('\n')
      }
    ]

    for (const p of alphaPages) {
      this.writeMarkdownPageToDiskAndDb(p)
    }

    // Create an overview .md page for all other seeded books so every book opens with a real physical .md file
    for (const b of initialBooks) {
      if (b.id === 'book-alpha') continue
      const slug = slugify(b.title)
      this.writeMarkdownPageToDiskAndDb({
        id: `page-${b.id}-1`,
        book_id: b.id,
        book_slug: slug,
        title: '01-overview.md',
        file_name: '01-overview.md',
        linked_todos: [],
        linked_agendas: [],
        content: [
          `# ${b.title} — Project Overview`,
          '',
          `> ${b.description}`,
          '',
          '## Key Objectives & Notes',
          '- [x] Initialize project book in local SQLite3 + Markdown vault',
          '- [ ] Add detailed technical notes and references',
          '',
          '```markdown',
          `Vault path: notes/${slug}/01-overview.md`,
          '```'
        ].join('\n')
      })
    }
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
