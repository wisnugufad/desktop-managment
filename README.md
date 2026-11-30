# Desktop Management — Spatial Retro Room Workspace

> **A 100% Local-First, Cross-Platform Spatial Productivity & Desktop Management Application**  
> Organize your daily tasks, meeting agendas, and multi-project Markdown documentation inside a distraction-free **Retro 2D Animation Room** (**Digital Clock & Vault Bar**, **Room Wall Sticky Notes**, **Monthly Calendar**, and an interactive **Project Bookshelf**).

![Desktop Management Spatial Workspace](./assets/concept-mockup.jpg)

---

## 🌟 Product Overview & Core Concept

**Desktop Management** replaces cluttered desktop icons, scattered sticky notes, and cloud-locked productivity tools with a single **Spatial Room Workspace** (`100vw × 100vh`) that runs **100% offline on your local machine** across **Linux**, **Windows**, and **macOS**.

Instead of nested menus and complex folder trees, your workspace is modeled after a physical room with three intuitive spatial zones and a dedicated top clock/control module:

1. **Top-Left Module — Retro Digital Clock & Vault Control (`DigitalClockCard`):**
   - Displays a real-time digital clock (`HH:MM:SS`), current day badge, full date, and a dedicated **Gear-Cog (`⚙️`) Settings Button** to configure your local **SQLite3 + Markdown Vault path** and **OS Auto-Start on Boot**.
2. **Left Panel — Room Wall (`WallBoardPanel`):**
   - A corkboard-inspired wall for your daily **Sticky Notes & Checklists**.
   - Supports interactive task checkboxes, category tags (`Design`, `Dev`, `Urgent`, `Personal`, etc.), relational linking to specific Project Books, and custom color themes with automatic text contrast.
3. **Center Panel — Monthly Calendar & Today's Agenda Tray (`AgendaCalendarPanel`):**
   - A clean monthly calendar grid (`< Month Year >`) displaying color-coded **Meeting & Agenda Pills**.
   - Includes a dedicated **Today's Agenda Tray** directly below the calendar grid showing the active day's schedule, times, linked project books, a quick `Jump to Today` action, and `+ Add Agenda` button.
   - Click any date or event badge to manage schedules, set times, and optionally link meetings to a Project Book (defaults to `— None —`).
4. **Right Panel — Dynamic Project Bookshelf (`ProjectBookshelfPanel`):**
   - A 3-tier wooden bookcase where **every project is represented as a 100% upright vertical book spine**.
   - **Responsive Shelf Capacity (`ResizeObserver`):** Automatically calculates how many books fit side-by-side based on your current screen/window width (`vwidth`) before wrapping books to the lower shelf.
   - **Drag & Drop Organization:** Reorder books freely across shelves via native drag-and-drop, automatically persisting the new order into SQLite3 (`sort_order`).
   - **Status Filter (`Active` | `Archived`) & Multi-Shelf Pagination (`< Shelf 1 / N >`):** Keep active projects focused while archiving completed project books without losing any notes or relational links.

---

## ✨ Key Features

- **100% Offline-First Hybrid Storage (SQLite3 + Physical Markdown `.md`):**
  - Fast relational indexing for To-Dos, Calendar Agendas, Book metadata, and cross-references in **SQLite3 (`app.db`)**.
  - Long-form project notes are stored as pure, human-readable **Markdown (`.md`) files** inside your local vault folder (`notes/<project-slug>/*.md`), ready to be opened in VS Code, Obsidian, or any text editor.
- **Portable Custom Vault Folder & OS AppData Support:**
  - Store data in the default OS `AppData` directory or pick any **Custom Vault Folder** on your disk. All file paths in SQLite are stored **relatively**, making your entire vault 100% portable across Linux, Windows, and macOS.
- **Coolors Palette 144 + Custom HEX Color Picker & Auto-Contrast:**
  - Built around a warm retro cel-shaded palette (**Rich Coffee Brown `#6A453B`**, **Warm Camel `#CEAA7A`**, **Soft Parchment `#E9E2CE`**, **Steel Blue `#7399BD`**, and **Deep Navy `#1C477F`**).
  - Every Sticky Note, Calendar Agenda, and Project Book includes **5 default preset swatches** plus a **Custom HEX Color Picker (`q-color`)** powered by an automatic **YIQ Luminance Auto-Contrast Engine** so text is always crisp and readable regardless of your background color choice.
- **Drag & Drop Bookshelf Reordering:**
  - Drag and drop project books directly on the shelf to prioritize or group projects, persisted immediately to SQLite3.
- **Full-Feature Markdown (`.md`) & Official Mermaid.js Diagram Engine:**
  - Powered by **Marked (GitHub Flavored Markdown)** and the official **Mermaid.js** library (lazy-loaded on demand with Coolors Palette 144 theming).
  - Supports **100% native `.md` preview fidelity**: Mermaid diagrams (`flowchart`, `sequenceDiagram`, `classDiagram`, `stateDiagram-v2`, `erDiagram`, `gantt`, `mindmap`), GFM & HTML tables, relative & external images (`![alt](path)` and `<img>`), interactive checklists, code blocks, blockquotes, and inline formatting.

---

## 🎨 UI/UX & CRUD Workflows

### 1. Creating, Editing, & Deleting Items (Sticky Notes, Agendas, & Project Books)

All Create, Read, Update, and Delete (CRUD) interactions use tactile retro dialogs (`q-dialog`) with bold `#6A453B` ink outlines and offset block shadows:

![CRUD Modals Showcase](./assets/concept-modals-crud.jpg)

| Dialog / Module | Basic UI/UX & CRUD Capabilities |
| :--- | :--- |
| **Add / Edit Sticky Note** | - Edit **Title**, **Category Tag**, and link to an existing **Project Book**.<br>- Add, check/uncheck, or remove individual checklist items (`+ Add Item`).<br>- Choose from **5 Palette 144 Swatches** or open **`+ Custom HEX`** with live auto-contrast badge preview.<br>- Instant **Save Note** or **Delete Note**. |
| **Manage Date Agenda** | - Clicking any calendar date opens the schedule manager for that day.<br>- Lists all scheduled events for that date with inline **Edit (`✏️`)** and **Delete (`🗑️`)** buttons.<br>- Includes an **Add / Edit Agenda** form with **Event Title**, **Time**, **Linked Project Book**, and **Preset + Custom Color Picker**. |
| **Add / Edit Project Book** | - Features a **Live Upright Book Spine Preview** on the left side of the modal that updates its background color, vertical title, and auto-contrast text in real time.<br>- Configure **Title**, **Description/Tag**, **Shelf Status (`Active` / `Archived`)**, and **Spine Color**.<br>- Supports **Archive Book** (moves to the `Archived` filter tab) or permanent **Delete** (removes SQLite records and `.md` directory). |

---

### 2. Inside a Project Book — Markdown Notes Workspace & Relational Index

Clicking any book spine on the Bookshelf transitions the workspace into the **Project Book Markdown Workspace** (`ProjectNotesDialog.vue`):

![Inside Project Book Markdown Workspace](./assets/concept-book-notes.jpg)

- **Top Header Bar:**
  - `← Back to Room` button to return to the 3-panel spatial room view.
  - Displays the active book spine badge, book title, relative vault path (`notes/<project-slug>/`), `+ New Page (.md)` button, and `Delete Book` action.
- **Left Sidebar — Pages (`.md`) & Linked References (SQLite Index):**
  - **Pages (`.md`):** Browse, create (`+ Add Page`), rename (`✏️`), or delete (`🗑️`) individual Markdown files inside the project book (e.g., `01-architecture.md`, `02-api-spec.md`, `03-meeting-notes.md`).
  - **Linked References (SQLite Index):** Automatically displays all **Sticky Notes** and **Calendar Agendas** linked to this Project Book via SQLite foreign references.
- **Right Main Area — Full GFM Markdown Reader, Official Mermaid Renderer & Split Editor:**
  - **Formatting Toolbar:** Quick actions for `Bold (B)`, `Italic (I)`, `Heading (H)`, `Checklist`, `Code (<>)`, `Image (🖼️)`, `Table (⊞)`, `Mermaid (⬡)`, `Link to To-Do/Agenda` (relational linker modal), view mode toggle (`Full Rendered View` / `Edit Raw .md`), and `Save .md`.
  - **100% Native Markdown & Mermaid.js Fidelity:** Renders GitHub Flavored Markdown tables, HTML `<table>` / `<img>` tags, local vault images (`/api/vault/asset`), and official **Mermaid.js** diagrams (` ```mermaid `) identically to VS Code and GitHub `.md` previews.
  - **Interactive Checklists:** Check/uncheck Markdown task items (`- [x]`) directly inside the rendered preview, automatically saving changes back to the physical `.md` file on disk and updating the SHA-256 checksum in SQLite3.

---

## 🛠️ Tech Stack & Architecture

### Built With
- **Languages:** JavaScript (ES Modules, Node.js 22+), HTML5, CSS3 / SASS, SQL, Markdown
- **Frontend Framework:** [Vue 3](https://vuejs.org/) (`<script setup>` Composition API) + [Quasar Framework v2](https://quasar.dev/)
- **Markdown & Diagram Rendering Engine:**
  - [Marked](https://marked.js.org/) — Full **GitHub Flavored Markdown (GFM)** parser & compiler (tables, task lists, blockquotes, code blocks, raw HTML, and relative vault image resolution).
  - [Mermaid.js](https://mermaid.js.org/) (`mermaid`) — Official **Dagre-based diagram & flowchart rendering engine** (lazy-loaded on demand and styled with Coolors Palette 144) for 1:1 visual parity with GitHub and IDE Markdown previews.
- **State Management:** [Pinia](https://pinia.vuejs.org/) (`useWorkspaceStore`)
- **Build Tool & Dev Server:** [Vite 5](https://vitejs.dev/) with custom middleware API plugin (`hybridVaultVitePlugin`)
- **Desktop Runtime Wrapper:** Cross-platform WebView / Electron (`electron/main.cjs`) & Tauri-compatible architecture for **Linux** (`.AppImage` / `.deb`), **Windows** (`.exe` / `.msi`), and **macOS** (`.dmg` / `.app`)
- **Hybrid Local Storage System:**
  - **Relational Database:** Built-in **SQLite3** (`node:sqlite` `DatabaseSync` → `app.db`) storing `sticky_notes`, `agendas`, `project_books`, and `notes_index`.
  - **Document Vault:** Physical **Markdown (`.md`)** files organized per project book (`<vault_root>/notes/<project-slug>/*.md`) with relative path logging and SHA-256 integrity checksums in SQLite3.
  - **Bootstrap Configuration:** Cross-platform OS `bootstrap.json` (`~/.config/desktop-management/bootstrap.json` on Linux, `%APPDATA%` on Windows, `~/Library/Application Support` on macOS).

```mermaid
flowchart LR
    UI["Vue 3 + Quasar UI\n(Pinia Store & Drag-and-Drop)"] --> API["Local Vault Engine\n(server/vaultEngine.js)"]
    API --> DB[("SQLite3 (app.db)\n- sticky_notes\n- agendas\n- project_books (sort_order)\n- notes_index (metadata & links)")]
    API --> MD["Local Markdown Vault\nnotes/<project-slug>/*.md\narchive/<project-slug>/*.md"]
    DB -. "Relative Path & Foreign Key\n(linked_book_id)" .-> MD
```

---

## 🤖 AI Model & Development Credits

This product concept, spatial UI/UX architecture, visual mockups, and full-stack hybrid SQLite3 + Markdown implementation were designed and built with:

- **AI Agent / Platform:** **Google Antigravity** (by Google DeepMind)
- **AI Model:** **Gemini 4 Argon (Medium)**
- **Visual Mockup Generation:** Built-in Antigravity Image Generator Subagent + Python Cairo Vector Compositing (Coolors Palette 144)

---

## 🚀 Getting Started

### Prerequisites
- **Node.js v22.5+** (includes built-in native `node:sqlite` support out of the box — zero C++ compilation required)
- **npm v10+**

### Installation & Running Locally

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/desktop-managment.git
cd desktop-managment

# 2. Install dependencies
npm install

# 3. Build Web Production Bundle (outputs to dist/)
npm run build:web

# 4. Run Standalone Production Web Server (http://127.0.0.1:5173)
npm run start:web
```

For hot-reload development mode:
```bash
npm run dev
```

---

### 📦 Cross-Platform Build Commands (Web, Linux, Windows, macOS)

> **Note:** Your personal local database (`vault-data/` and `.vault-bootstrap.json`) is automatically excluded from all builds (`!vault-data/**/*`), so you can build and distribute packages at any time without clearing your local data.

#### 1. Build for Web (Standalone Local Server)
```bash
npm run build:web
npm run start:web
```

#### 2. Build for Linux (`.AppImage` & `.deb` for Pop!_OS / Ubuntu / Debian)
```bash
# Install Electron packager once (if building native desktop installers)
npm install -D electron electron-builder

# Generate Linux .AppImage and .deb in release/
npm run build:linux
```

#### 3. Build for Windows (`.exe` Installer & Portable `.exe`)
```bash
# Generate Windows NSIS installer & Portable .exe in release/
npm run build:win
```

#### 4. Build for macOS (`.dmg`)
```bash
# Generate macOS .dmg in release/
npm run build:mac
```

---

## 📂 Project Structure

```text
desktop-managment/
├── assets/
│   ├── concept-mockup.jpg            # 3-panel spatial workspace + digital clock concept
│   ├── concept-modals-crud.jpg       # CRUD dialogs + custom color picker concept
│   └── concept-book-notes.jpg        # Inside Project Book Markdown workspace concept
├── electron/
│   └── main.cjs                      # Cross-platform desktop window entry
├── server/
│   ├── vaultEngine.js                # Hybrid SQLite3 (app.db) + Markdown (.md) storage engine
│   └── viteVaultPlugin.js            # Local API middleware for SQLite & filesystem I/O
├── src/
│   ├── components/
│   │   ├── DigitalClockCard.vue      # Top-left retro digital clock + Gear-Cog settings button
│   │   ├── WallBoardPanel.vue        # Room Wall sticky notes board & CRUD dialog
│   │   ├── AgendaCalendarPanel.vue   # Monthly calendar grid & date agenda CRUD dialog
│   │   ├── ProjectBookshelfPanel.vue # Responsive 3-tier bookshelf, drag & drop, filter & pagination
│   │   ├── ProjectNotesDialog.vue    # Fullscreen Markdown notes reader/editor & SQLite linked refs
│   │   ├── ColorSwatchesPicker.vue   # Coolors Palette 144 presets + Custom HEX picker + auto-contrast
│   │   └── VaultSettingsModal.vue    # Custom Vault folder picker & OS Auto-Start settings
│   ├── stores/
│   │   └── useWorkspaceStore.js      # Pinia reactive store synced with SQLite3 + Markdown vault
│   ├── styles/
│   │   └── retro.css                 # Retro 2D animation cel-shaded theme (Palette 144)
│   ├── utils/
│   │   └── palette.js                # Palette 144 constants & YIQ luminance auto-contrast helper
│   ├── App.vue                       # Root spatial layout
│   └── main.js                       # Vue 3 + Quasar + Pinia bootstrap
├── TASK.md                           # Interactive feature specification & cross-platform blueprint
├── package.json
└── vite.config.js
```
