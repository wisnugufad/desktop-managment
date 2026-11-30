<template>
  <div v-if="store.activeBook" class="book-notes-workspace">
    <!-- Top Header Bar -->
    <header class="book-top-bar">
      <div class="row items-center q-gutter-md">
        <button
          type="button"
          class="retro-btn"
          @click="store.closeBookWorkspace()"
        >
          ← Back to Room
        </button>

        <div class="row items-center q-gutter-sm">
          <span
            class="mini-book-badge"
            :style="{
              backgroundColor: store.activeBook.color || '#1C477F',
              color: getAutoContrastText(store.activeBook.color || '#1C477F')
            }"
          />
          <h1 class="book-workspace-title">
            {{ store.activeBook.title }}
          </h1>
          <span class="vault-relative-chip mono-text">
            {{ activeFolderDisplay }}
          </span>
        </div>
      </div>

      <div class="row items-center q-gutter-sm">
        <button
          type="button"
          class="retro-btn retro-btn-steel"
          @click="promptNewPage"
        >
          + New Page (.md)
        </button>
        <button
          type="button"
          class="retro-btn retro-btn-danger"
          @click="confirmDeleteBook"
        >
          Delete Book
        </button>
      </div>
    </header>

    <!-- Main 2-Column Body: Left Sidebar (Pages + Linked References) & Right Markdown Editor -->
    <div class="book-workspace-body">
      <!-- Left Sidebar -->
      <aside class="book-left-sidebar">
        <div class="sidebar-section-title">Pages (.md)</div>

        <div class="pages-list">
          <div
            v-for="page in store.activeBookPages"
            :key="page.id"
            class="page-item-row"
            :class="{ active: page.id === store.activePageId }"
            @click="selectPage(page)"
          >
            <span class="md-file-badge mono-text">md</span>
            <span class="page-file-name">{{ page.file_name }}</span>

            <div class="row items-center no-wrap q-gutter-xs q-ml-auto" @click.stop>
              <button
                type="button"
                class="page-row-icon-btn"
                title="Rename .md file"
                @click="openRenamePageModal(page)"
              >
                <q-icon name="edit" size="15px" />
              </button>
              <button
                type="button"
                class="page-row-icon-btn danger"
                title="Delete .md file"
                @click="handleDeletePage(page)"
              >
                <q-icon name="delete_outline" size="16px" />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="retro-btn full-width q-mt-sm"
          @click="promptNewPage"
        >
          + Add Page
        </button>

        <!-- Linked References (SQLite Index) Box -->
        <div class="linked-references-box q-mt-md">
          <div class="row items-center justify-between q-mb-sm">
            <span class="text-weight-bolder" style="font-size: 0.9rem">
              Linked References
              <span class="text-weight-regular" style="font-size: 0.78rem">(SQLite Index)</span>
            </span>
          </div>

          <div v-if="linkedTodos.length === 0 && linkedAgendas.length === 0" class="text-caption" style="color: #6A453B">
            No sticky notes or calendar agendas linked yet. Click "Link to To-Do/Agenda" in the toolbar to connect items.
          </div>

          <div class="linked-refs-stack">
            <!-- Linked Sticky Notes -->
            <div
              v-for="todo in linkedTodos"
              :key="`ref-todo-${todo.id}`"
              class="linked-ref-item"
            >
              <div
                class="ref-swatch-note"
                :style="{ backgroundColor: todo.color || '#7399BD' }"
              />
              <div class="col" style="min-width: 0">
                <div class="ref-item-title">{{ todo.title }}</div>
                <div class="row items-center q-gutter-xs q-mt-xs">
                  <span
                    class="ref-hex-pill mono-text"
                    :style="{
                      backgroundColor: todo.color || '#7399BD',
                      color: getAutoContrastText(todo.color || '#7399BD')
                    }"
                  >
                    {{ todo.color }}
                  </span>
                  <span class="ref-type-chip">Sticky Note ({{ todo.tag }})</span>
                </div>
              </div>
            </div>

            <!-- Linked Calendar Agendas -->
            <div
              v-for="ag in linkedAgendas"
              :key="`ref-ag-${ag.id}`"
              class="linked-ref-item"
            >
              <div
                class="ref-swatch-note"
                :style="{ backgroundColor: ag.color || '#CEAA7A' }"
              />
              <div class="col" style="min-width: 0">
                <div class="ref-item-title">{{ ag.title }} — {{ formatShortDate(ag.date) }}</div>
                <div class="row items-center q-gutter-xs q-mt-xs">
                  <span
                    class="ref-hex-pill mono-text"
                    :style="{
                      backgroundColor: ag.color || '#CEAA7A',
                      color: getAutoContrastText(ag.color || '#CEAA7A')
                    }"
                  >
                    {{ ag.color }}
                  </span>
                  <span
                    class="ref-hex-pill mono-text"
                    :style="{
                      backgroundColor: store.activeBook.color || '#1C477F',
                      color: getAutoContrastText(store.activeBook.color || '#1C477F')
                    }"
                  >
                    {{ store.activeBook.color }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- Right Main Markdown Editor & Full GFM + Mermaid Preview -->
      <main class="book-right-editor-card">
        <!-- Formatting Toolbar -->
        <div class="editor-toolbar">
          <div class="row items-center q-gutter-xs flex-wrap">
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('**bold**')">
              <strong>Bold (B)</strong>
            </button>
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('*italic*')">
              <em>Italic (I)</em>
            </button>
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('\n## Heading\n')">
              Heading (H)
            </button>
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('\n- [ ] Task item')">
              Checklist
            </button>
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('\n```python\nprint(&quot;Hello Vault&quot;)\n```\n')">
              Code (&lt;&gt;)
            </button>
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('\n![Concept Image](./assets/concept-mockup.jpg)\n')">
              Image (🖼️)
            </button>
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('\n| Column 1 | Column 2 |\n| :--- | :--- |\n| Value A | Value B |\n')">
              Table (⊞)
            </button>
            <button type="button" class="toolbar-chip-btn" @click="insertMarkdown('\n```mermaid\nflowchart LR\n    UI[&quot;Vue 3 + Quasar UI&quot;] --&gt; API[&quot;Local Vault Engine&quot;]\n    API --&gt; DB[(&quot;SQLite3 (app.db)&quot;)]\n    API --&gt; MD[&quot;Local Markdown Vault&quot;]\n    DB -. &quot;Relative Path&quot; .-&gt; MD\n```\n')">
              Mermaid (⬡)
            </button>
            <button type="button" class="toolbar-chip-btn" @click="linkModalOpen = true">
              Link to To-Do/Agenda
            </button>
            <button
              type="button"
              class="toolbar-chip-btn"
              :class="{ 'active-mode': viewMode === 'edit' }"
              @click="toggleViewMode"
            >
              {{ viewMode === 'preview' ? 'Edit Raw .md' : 'Full Rendered View' }}
            </button>
          </div>

          <div class="row items-center q-gutter-sm">
            <span v-if="saveStatusText" class="text-caption text-weight-bold" style="color: #1C477F">
              {{ saveStatusText }}
            </span>
            <button
              type="button"
              class="retro-btn retro-btn-navy"
              @click="saveCurrentPage"
            >
              Save .md
            </button>
          </div>
        </div>

        <!-- Parchment Document Sheet -->
        <div class="markdown-document-sheet">
          <!-- Split Edit + Live Preview Mode -->
          <div v-if="viewMode === 'edit'" class="editor-split-container">
            <textarea
              ref="textareaRef"
              v-model="draftContent"
              class="raw-markdown-textarea mono-text"
              placeholder="Write your Markdown notes here..."
              @keydown.ctrl.s.prevent="saveCurrentPage"
            />
            <div
              ref="splitPreviewContainerRef"
              class="rendered-markdown-pane gfm-markdown-body"
              @click="onPreviewClick"
              v-html="renderedHtml"
            />
          </div>

          <!-- Full View Markdown Preview (100% GFM + Official Mermaid.js) -->
          <div
            v-else
            ref="fullPreviewContainerRef"
            class="rendered-markdown-full gfm-markdown-body"
            @click="onPreviewClick"
            v-html="renderedHtml"
          />
        </div>
      </main>
    </div>

    <!-- Modal: Create / Rename .md Page -->
    <q-dialog v-model="pageModalOpen">
      <div class="retro-modal-card" style="max-width: 400px">
        <h3 class="text-h6 text-weight-bolder q-mt-none q-mb-sm">
          {{ editingPageId ? 'Rename Markdown Page' : 'New Markdown Page (.md)' }}
        </h3>
        <div class="q-mb-md">
          <label class="retro-field-label">File Name (.md)</label>
          <input
            v-model="pageFileNameInput"
            type="text"
            class="retro-input-box mono-text"
            placeholder="e.g. 04-release-notes.md"
            @keyup.enter="confirmPageModal"
          />
        </div>
        <div class="row justify-end q-gutter-sm">
          <button type="button" class="retro-btn" @click="pageModalOpen = false">Cancel</button>
          <button type="button" class="retro-btn retro-btn-navy" @click="confirmPageModal">
            Save Page
          </button>
        </div>
      </div>
    </q-dialog>

    <!-- Modal: Link Page / Book to Sticky Notes & Calendar Agendas (SQLite Relational Index) -->
    <q-dialog v-model="linkModalOpen">
      <div class="retro-modal-card" style="max-width: 460px">
        <div class="row items-center justify-between q-mb-sm">
          <h3 class="text-h6 text-weight-bolder q-my-none">
            Link To-Do &amp; Agenda References
          </h3>
          <q-btn flat dense round icon="close" @click="linkModalOpen = false" />
        </div>
        <p class="text-caption text-weight-bold q-mt-none q-mb-md" style="color: #6A453B">
          Select Sticky Notes and Calendar Agendas to link with <strong>{{ store.activeBook.title }}</strong> in SQLite (<code>app.db</code>):
        </p>

        <div class="retro-modal-inner q-pa-md q-mb-md" style="max-height: 320px; overflow-y: auto">
          <div class="retro-field-label">Sticky Notes (Room Wall)</div>
          <div
            v-for="note in store.stickyNotes"
            :key="note.id"
            class="row items-center q-gutter-sm q-mb-xs"
          >
            <input
              type="checkbox"
              :checked="isTodoLinked(note)"
              @change="toggleTodoLink(note)"
            />
            <span
              class="ref-hex-pill mono-text"
              :style="{
                backgroundColor: note.color,
                color: getAutoContrastText(note.color)
              }"
            >
              {{ note.tag }}
            </span>
            <span class="text-weight-bold">{{ note.title }}</span>
          </div>

          <hr class="q-my-sm" style="border: none; border-top: 1.5px solid #6A453B" />

          <div class="retro-field-label">Calendar Agendas</div>
          <div
            v-for="ag in store.agendas"
            :key="ag.id"
            class="row items-center q-gutter-sm q-mb-xs"
          >
            <input
              type="checkbox"
              :checked="isAgendaLinked(ag)"
              @change="toggleAgendaLink(ag)"
            />
            <span
              class="ref-hex-pill mono-text"
              :style="{
                backgroundColor: ag.color,
                color: getAutoContrastText(ag.color)
              }"
            >
              {{ ag.date }}
            </span>
            <span class="text-weight-bold">{{ ag.title }} ({{ ag.time }})</span>
          </div>
        </div>

        <div class="row justify-end">
          <button type="button" class="retro-btn retro-btn-navy" @click="linkModalOpen = false">
            Done
          </button>
        </div>
      </div>
    </q-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { Marked } from 'marked'
import { useWorkspaceStore } from '../stores/useWorkspaceStore.js'
import { getAutoContrastText } from '../utils/palette.js'

const store = useWorkspaceStore()

const draftContent = ref('')
const viewMode = ref('preview') // 'preview' | 'edit'
const saveStatusText = ref('')
const textareaRef = ref(null)
const fullPreviewContainerRef = ref(null)
const splitPreviewContainerRef = ref(null)

const pageModalOpen = ref(false)
const editingPageId = ref(null)
const pageFileNameInput = ref('')
const linkModalOpen = ref(false)

const currentPage = computed(() =>
  store.activeBookPages.find((p) => p.id === store.activePageId) || store.activeBookPages[0] || null
)

const activeFolderDisplay = computed(() => {
  if (!store.activeBook) return 'notes/'
  const folder = store.activeBook.status === 'archived' ? 'archive' : 'notes'
  return `${folder}/${store.activeBook.slug}/`
})

function resolveMarkdownImageUrl(src) {
  if (!src) return ''
  const trimmed = String(src).trim()
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed
  }
  const bookSlug = store.activeBook?.slug || ''
  return `/api/vault/asset?path=${encodeURIComponent(trimmed)}&book=${encodeURIComponent(bookSlug)}`
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Configure full GitHub Flavored Markdown (GFM) instance via official `marked`
 * - Supports GFM tables, task lists, blockquotes, fenced code blocks, Mermaid blocks, relative images, raw HTML
 */
const markedInstance = new Marked({
  gfm: true,
  breaks: true
})

markedInstance.use({
  renderer: {
    code(token) {
      const lang = (token.lang || '').trim().toLowerCase()
      const rawCode = token.text || ''
      if (lang === 'mermaid') {
        const encoded = encodeURIComponent(rawCode)
        return `<div class="mermaid-block-wrapper"><div class="mermaid-render-target" data-mermaid-code="${encoded}">Rendering Mermaid diagram...</div></div>`
      }
      return `<pre class="md-code-block mono-text"><code class="language-${escapeHtml(lang)}">${escapeHtml(rawCode)}</code></pre>`
    },
    image(token) {
      const resolvedSrc = resolveMarkdownImageUrl(token.href)
      const alt = escapeHtml(token.text || '')
      const titleAttr = token.title ? ` title="${escapeHtml(token.title)}"` : ''
      const captionHtml = alt ? `<figcaption class="md-image-caption">${alt}</figcaption>` : ''
      return `<figure class="md-image-figure"><img src="${resolvedSrc}" alt="${alt}"${titleAttr} class="md-rendered-img" loading="lazy" />${captionHtml}</figure>`
    }
  }
})

/**
 * Normalize raw markdown before passing to `marked`:
 * 1. If a user pasted blank lines between Markdown pipe table rows (`| ... |\n\n| ... |`), collapse blank lines inside pipe tables so GFM table parser parses it as one unified table.
 * 2. Rewrite relative `<img src="./...">` HTML tags so they resolve through `/api/vault/asset`.
 */
function preprocessMarkdown(rawMd) {
  if (!rawMd) return ''
  const lines = String(rawMd).split('\n')
  const normalized = []

  for (let i = 0; i < lines.length; i++) {
    const curr = lines[i]
    const prev = normalized[normalized.length - 1]
    const next = lines[i + 1]
    if (
      curr.trim() === '' &&
      prev &&
      prev.trim().startsWith('|') &&
      next &&
      next.trim().startsWith('|')
    ) {
      continue
    }
    normalized.push(curr)
  }

  let joined = normalized.join('\n')

  // Also fix common typo `<table >` at end of HTML table to `</table>`
  joined = joined.replace(/(<\/tr>\s*)<table\s*>/gi, '$1</table>')

  // Rewrite raw HTML <img src="..."> with local relative paths
  joined = joined.replace(/<img([^>]*?)src=["']([^"']+)["']([^>]*)>/gi, (full, pre, srcVal, post) => {
    const resolved = resolveMarkdownImageUrl(srcVal)
    return `<img${pre}src="${resolved}" class="md-rendered-img"${post}>`
  })

  return joined
}

let checkboxCounter = 0

const renderedHtml = computed(() => {
  const prepped = preprocessMarkdown(draftContent.value)
  let html = markedInstance.parse(prepped)

  // Make GFM task list checkboxes interactive (remove `disabled=""` and attach data-check-idx)
  checkboxCounter = 0
  html = html.replace(/<input([^>]*?)type=["']checkbox["']([^>]*)>/gi, (match) => {
    const isChecked = /checked/i.test(match)
    const idx = checkboxCounter++
    return `<input type="checkbox" class="md-interactive-checkbox" data-check-index="${idx}" ${isChecked ? 'checked' : ''} />`
  })

  return html
})

// Official Mermaid.js Lazy Loader & Renderer (100% identical to GitHub / VS Code .md preview)
let mermaidApi = null
let mermaidRenderSeq = 0

async function getMermaidEngine() {
  if (mermaidApi) return mermaidApi
  const mod = await import('mermaid')
  mermaidApi = mod.default || mod
  mermaidApi.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'base',
    fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    flowchart: {
      htmlLabels: true,
      curve: 'basis',
      padding: 16,
      nodeSpacing: 45,
      rankSpacing: 55
    },
    themeVariables: {
      background: '#F5EFE2',
      primaryColor: '#E9E2CE',
      primaryTextColor: '#2B1810',
      primaryBorderColor: '#3B231C',
      secondaryColor: '#CEAA7A',
      secondaryTextColor: '#2B1810',
      secondaryBorderColor: '#3B231C',
      tertiaryColor: '#7399BD',
      tertiaryTextColor: '#1F140E',
      tertiaryBorderColor: '#3B231C',
      lineColor: '#3B231C',
      textColor: '#2B1810',
      mainBkg: '#E9E2CE',
      nodeBorder: '#3B231C',
      clusterBkg: '#EFE9D8',
      clusterBorder: '#6A453B',
      edgeLabelBackground: '#F2ECE0'
    }
  })
  return mermaidApi
}

async function renderAllMermaidBlocks() {
  await nextTick()
  const container =
    viewMode.value === 'edit' ? splitPreviewContainerRef.value : fullPreviewContainerRef.value
  if (!container) return

  const targets = container.querySelectorAll('.mermaid-render-target')
  if (!targets.length) return

  try {
    const mermaid = await getMermaidEngine()
    for (const el of targets) {
      const encoded = el.getAttribute('data-mermaid-code')
      if (!encoded) continue
      const code = decodeURIComponent(encoded).trim()
      if (!code) continue

      try {
        mermaidRenderSeq += 1
        const renderId = `mermaid-svg-${Date.now()}-${mermaidRenderSeq}`
        const { svg } = await mermaid.render(renderId, code)
        el.innerHTML = svg
      } catch (diagramErr) {
        el.innerHTML = `<pre class="md-mermaid-error mono-text">Mermaid Syntax Error:\n${escapeHtml(diagramErr.message || String(diagramErr))}\n\n${escapeHtml(code)}</pre>`
      }
    }
  } catch (err) {
    console.error('Mermaid load error:', err)
  }
}

// Interactive checkbox click handler inside rendered Markdown preview
async function onPreviewClick(event) {
  const target = event.target
  if (!target || !target.classList.contains('md-interactive-checkbox')) return

  const checkIndex = Number(target.getAttribute('data-check-index'))
  if (Number.isNaN(checkIndex)) return

  let currentMatchIdx = 0
  const lines = (draftContent.value || '').split('\n')
  let inCode = false

  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    if (t.startsWith('```')) {
      inCode = !inCode
      continue
    }
    if (inCode) continue

    if (/^(\s*[-*+]\s+\[)[ xX](\]\s+.*)$/.test(lines[i])) {
      if (currentMatchIdx === checkIndex) {
        const isChecked = /^(\s*[-*+]\s+\[)[xX](\]\s+.*)$/.test(lines[i])
        lines[i] = lines[i].replace(
          /^(\s*[-*+]\s+\[)[ xX](\]\s+.*)$/,
          `$1${isChecked ? ' ' : 'x'}$2`
        )
        draftContent.value = lines.join('\n')
        await saveCurrentPage()
        break
      }
      currentMatchIdx++
    }
  }
}

watch(
  currentPage,
  (page) => {
    draftContent.value = page ? page.content : ''
  },
  { immediate: true }
)

watch(
  [renderedHtml, viewMode],
  () => {
    renderAllMermaidBlocks()
  },
  { immediate: true }
)

onMounted(() => {
  renderAllMermaidBlocks()
})

function selectPage(page) {
  store.activePageId = page.id
}

function toggleViewMode() {
  viewMode.value = viewMode.value === 'preview' ? 'edit' : 'preview'
}

function insertMarkdown(snippet) {
  viewMode.value = 'edit'
  draftContent.value = `${draftContent.value}${snippet}`
}

async function saveCurrentPage() {
  if (!store.activeBook || !currentPage.value) return
  await store.saveMarkdownPage({
    id: currentPage.value.id,
    book_id: store.activeBook.id,
    file_name: currentPage.value.file_name,
    title: currentPage.value.title,
    content: draftContent.value,
    linked_todos: currentPage.value.linked_todos,
    linked_agendas: currentPage.value.linked_agendas
  })
  saveStatusText.value = 'Saved to disk (.md) & SQLite!'
  setTimeout(() => {
    saveStatusText.value = ''
  }, 2200)
}

function promptNewPage() {
  editingPageId.value = null
  const nextNum = String(store.activeBookPages.length + 1).padStart(2, '0')
  pageFileNameInput.value = `${nextNum}-notes.md`
  pageModalOpen.value = true
}

function openRenamePageModal(page) {
  editingPageId.value = page.id
  pageFileNameInput.value = page.file_name
  pageModalOpen.value = true
}

async function confirmPageModal() {
  if (!store.activeBook || !pageFileNameInput.value.trim()) return
  const cleanName = pageFileNameInput.value.trim().endsWith('.md')
    ? pageFileNameInput.value.trim()
    : `${pageFileNameInput.value.trim()}.md`

  if (editingPageId.value) {
    const targetPage = store.activeBookPages.find((p) => p.id === editingPageId.value)
    if (targetPage) {
      await store.saveMarkdownPage({
        id: targetPage.id,
        book_id: store.activeBook.id,
        file_name: cleanName,
        title: cleanName,
        content: targetPage.id === currentPage.value?.id ? draftContent.value : targetPage.content
      })
    }
  } else {
    const newId = `page-${Date.now()}`
    await store.saveMarkdownPage({
      id: newId,
      book_id: store.activeBook.id,
      file_name: cleanName,
      title: cleanName,
      content: `# ${store.activeBook.title} — ${cleanName.replace(/\.md$/, '')}\n\nWrite your markdown notes here...\n\n- [ ] Action item 1`
    })
    store.activePageId = newId
  }
  pageModalOpen.value = false
}

async function handleDeletePage(page) {
  if (store.activeBookPages.length <= 1) return
  await store.deleteMarkdownPage(page.id)
}

async function confirmDeleteBook() {
  if (!store.activeBook) return
  await store.archiveOrDeleteBook(store.activeBook.id, 'delete')
}

// Linked References (SQLite Index: Sticky Notes & Agendas linked to this Project Book)
const linkedTodos = computed(() => {
  if (!store.activeBook) return []
  const pageTodoIds = new Set(currentPage.value?.linked_todos || [])
  return store.stickyNotes.filter(
    (n) => n.linked_book_id === store.activeBook.id || pageTodoIds.has(n.id)
  )
})

const linkedAgendas = computed(() => {
  if (!store.activeBook) return []
  const pageAgendaIds = new Set(currentPage.value?.linked_agendas || [])
  return store.agendas.filter(
    (a) => a.linked_book_id === store.activeBook.id || pageAgendaIds.has(a.id)
  )
})

function isTodoLinked(note) {
  if (!store.activeBook) return false
  return note.linked_book_id === store.activeBook.id
}

async function toggleTodoLink(note) {
  if (!store.activeBook) return
  const nextBookId = note.linked_book_id === store.activeBook.id ? null : store.activeBook.id
  await store.saveStickyNote({
    ...note,
    linked_book_id: nextBookId
  })
}

function isAgendaLinked(ag) {
  if (!store.activeBook) return false
  return ag.linked_book_id === store.activeBook.id
}

async function toggleAgendaLink(ag) {
  if (!store.activeBook) return
  const nextBookId = ag.linked_book_id === store.activeBook.id ? null : store.activeBook.id
  await store.saveAgenda({
    ...ag,
    linked_book_id: nextBookId
  })
}

function formatShortDate(dateStr) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.book-notes-workspace {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.book-top-bar {
  background-color: #F2ECE0;
  border: 2.5px solid #3B231C;
  border-radius: 14px;
  box-shadow: -5px 6px 0 #6A453B;
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.mini-book-badge {
  width: 22px;
  height: 30px;
  border: 2px solid #2B1810;
  border-radius: 3px;
  box-shadow: -2px 2px 0 #6A453B;
  display: inline-block;
}

.book-workspace-title {
  font-size: 1.4rem;
  font-weight: 800;
  margin: 0;
  color: #3B231C;
}

.vault-relative-chip {
  background-color: #DFD5BC;
  border: 1.5px solid #6A453B;
  border-radius: 14px;
  padding: 3px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #54372E;
}

.book-workspace-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 20px;
}

.book-left-sidebar {
  background-color: #F2ECE0;
  border: 2.5px solid #3B231C;
  border-radius: 16px;
  box-shadow: -7px 8px 0 #6A453B;
  padding: 16px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
}

.sidebar-section-title {
  font-size: 1.05rem;
  font-weight: 800;
  margin-bottom: 10px;
  color: #3B231C;
}

.pages-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.page-item-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 2px solid transparent;
  cursor: pointer;
  font-weight: 700;
  font-size: 0.88rem;
  color: #3B231C;
  transition: background-color 0.12s ease;
}

.page-item-row:hover {
  background-color: #E3D9C1;
}

.page-item-row.active {
  background-color: #CEAA7A;
  border-color: #3B231C;
  box-shadow: 0 2px 0 #6A453B;
}

.md-file-badge {
  font-size: 0.65rem;
  font-weight: 800;
  border: 1.5px solid #3B231C;
  border-radius: 4px;
  padding: 1px 4px;
  background-color: #F2ECE0;
}

.page-file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-row-icon-btn {
  background: transparent;
  border: none;
  color: #3B231C;
  cursor: pointer;
  padding: 2px;
  border-radius: 4px;
  display: inline-flex;
}

.page-row-icon-btn:hover {
  background-color: rgba(59, 35, 28, 0.12);
}

.page-row-icon-btn.danger:hover {
  color: #8A3324;
}

.linked-references-box {
  margin-top: auto;
  background-color: #EAE2CE;
  border: 2px solid #3B231C;
  border-radius: 12px;
  padding: 12px;
}

.linked-refs-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.linked-ref-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ref-swatch-note {
  width: 34px;
  height: 36px;
  border: 2px solid #3B231C;
  border-radius: 4px;
  box-shadow: -2px 2px 0 #6A453B;
  flex-shrink: 0;
}

.ref-item-title {
  font-size: 0.85rem;
  font-weight: 800;
  color: #2B1B15;
  line-height: 1.2;
}

.ref-hex-pill {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 8px;
  border: 1.2px solid #3B231C;
}

.ref-type-chip {
  font-size: 0.68rem;
  font-weight: 700;
  color: #6A453B;
}

/* Right Main Editor Card */
.book-right-editor-card {
  background-color: #F2ECE0;
  border: 2.5px solid #3B231C;
  border-radius: 16px;
  box-shadow: -7px 8px 0 #6A453B;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.editor-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
  flex-shrink: 0;
}

.toolbar-chip-btn {
  background-color: #EAE2CE;
  border: 2px solid #3B231C;
  border-radius: 8px;
  padding: 5px 11px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #3B231C;
  cursor: pointer;
  box-shadow: 0 2px 0 #6A453B;
}

.toolbar-chip-btn:hover,
.toolbar-chip-btn.active-mode {
  background-color: #CEAA7A;
}

.markdown-document-sheet {
  flex: 1;
  min-height: 0;
  background-color: #F5EFE2;
  border: 2.3px solid #3B231C;
  border-radius: 14px;
  padding: 24px 28px;
  overflow-y: auto;
}

.editor-split-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  height: 100%;
}

.raw-markdown-textarea {
  width: 100%;
  height: 100%;
  min-height: 360px;
  background-color: #EAE2CE;
  border: 2px solid #3B231C;
  border-radius: 10px;
  padding: 14px;
  font-size: 0.88rem;
  color: #2B1B15;
  resize: none;
  outline: none;
}

.rendered-markdown-pane {
  overflow-y: auto;
  padding-right: 6px;
}

.retro-modal-inner {
  border: 2px solid #3B231C;
  border-radius: 12px;
  background-color: #EFE9D8;
}

/* ============================================================================
   Full GitHub Flavored Markdown (GFM) & Official Mermaid.js Styling (Palette 144)
   ============================================================================ */
.gfm-markdown-body {
  color: #2B1B15;
  font-size: 0.96rem;
  line-height: 1.6;
  word-wrap: break-word;
}

.gfm-markdown-body :deep(h1) {
  font-size: 1.8rem;
  font-weight: 900;
  color: #2B1810;
  margin: 0 0 14px 0;
  padding-bottom: 8px;
  border-bottom: 2.2px solid rgba(106, 69, 59, 0.25);
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.gfm-markdown-body :deep(h2) {
  font-size: 1.32rem;
  font-weight: 800;
  color: #3B231C;
  margin: 22px 0 10px 0;
  padding-bottom: 5px;
  border-bottom: 1.5px dashed rgba(106, 69, 59, 0.25);
  line-height: 1.3;
}

.gfm-markdown-body :deep(h3) {
  font-size: 1.1rem;
  font-weight: 800;
  color: #6A453B;
  margin: 18px 0 8px 0;
  line-height: 1.35;
}

.gfm-markdown-body :deep(h4),
.gfm-markdown-body :deep(h5),
.gfm-markdown-body :deep(h6) {
  font-size: 0.98rem;
  font-weight: 800;
  color: #3B231C;
  margin: 14px 0 6px 0;
}

.gfm-markdown-body :deep(p) {
  margin: 0 0 14px 0;
}

.gfm-markdown-body :deep(hr) {
  border: none;
  border-top: 2px dashed rgba(106, 69, 59, 0.35);
  margin: 20px 0;
}

.gfm-markdown-body :deep(blockquote) {
  margin: 0 0 14px 0;
  padding: 10px 16px;
  background-color: #EAE2CE;
  border-left: 4px solid #1C477F;
  border-radius: 6px;
  font-weight: 600;
  color: #2B1810;
}

.gfm-markdown-body :deep(blockquote p:last-child) {
  margin-bottom: 0;
}

.gfm-markdown-body :deep(ul),
.gfm-markdown-body :deep(ol) {
  margin: 0 0 14px 0;
  padding-left: 24px;
}

.gfm-markdown-body :deep(li) {
  margin-bottom: 6px;
}

.gfm-markdown-body :deep(li > p) {
  margin-bottom: 4px;
}

.gfm-markdown-body :deep(.md-interactive-checkbox) {
  width: 18px;
  height: 18px;
  accent-color: #1C477F;
  cursor: pointer;
  vertical-align: middle;
  margin-right: 8px;
}

.gfm-markdown-body :deep(code) {
  font-family: 'JetBrains Mono', monospace;
  background-color: #DFD5BC;
  color: #3B231C;
  border: 1.3px solid #6A453B;
  border-radius: 5px;
  padding: 1px 6px;
  font-size: 0.84em;
  font-weight: 700;
}

.gfm-markdown-body :deep(pre.md-code-block) {
  background-color: #6A453B;
  color: #F6F2E6;
  border: 2.2px solid #2B1810;
  border-radius: 10px;
  padding: 14px 18px;
  font-size: 0.88rem;
  margin: 14px 0 18px 0;
  overflow-x: auto;
  box-shadow: -4px 4px 0 #3B231C;
}

.gfm-markdown-body :deep(pre.md-code-block code) {
  background: transparent;
  color: inherit;
  border: none;
  padding: 0;
  font-size: inherit;
  font-weight: 500;
}

.gfm-markdown-body :deep(a) {
  color: #1C477F;
  font-weight: 800;
  text-decoration: underline;
}

/* Images */
.gfm-markdown-body :deep(.md-image-figure) {
  margin: 16px 0 20px 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.gfm-markdown-body :deep(.md-rendered-img) {
  max-width: 100%;
  height: auto;
  border: 2.5px solid #3B231C;
  border-radius: 12px;
  box-shadow: -5px 6px 0 #6A453B;
  background-color: #EAE2CE;
}

.gfm-markdown-body :deep(.md-image-caption) {
  font-size: 0.78rem;
  font-weight: 700;
  color: #6A453B;
}

/* GFM & HTML Tables */
.gfm-markdown-body :deep(table) {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  margin: 16px 0 22px 0;
  border: 2.3px solid #3B231C;
  border-radius: 10px;
  box-shadow: -4px 5px 0 #6A453B;
  overflow: hidden;
  font-size: 0.88rem;
  background-color: #F2ECE0;
}

.gfm-markdown-body :deep(th) {
  background-color: #1C477F;
  color: #F6F2E6;
  font-weight: 800;
  text-align: left;
  padding: 10px 14px;
  border-bottom: 2.2px solid #3B231C;
  border-right: 1.5px solid #3B231C;
}

.gfm-markdown-body :deep(th:last-child) {
  border-right: none;
}

.gfm-markdown-body :deep(td) {
  padding: 10px 14px;
  border-bottom: 1.5px solid #6A453B;
  border-right: 1.5px solid #6A453B;
  vertical-align: top;
  line-height: 1.5;
  background-color: #F5EFE2;
}

.gfm-markdown-body :deep(tr:nth-child(even) td) {
  background-color: #EAE2CE;
}

.gfm-markdown-body :deep(tr:last-child td) {
  border-bottom: none;
}

.gfm-markdown-body :deep(td:last-child) {
  border-right: none;
}

/* Official Mermaid.js Diagram Container */
.gfm-markdown-body :deep(.mermaid-block-wrapper) {
  margin: 18px 0 22px 0;
  padding: 18px;
  background-color: #EFE9D8;
  border: 2.4px solid #3B231C;
  border-radius: 12px;
  box-shadow: -5px 6px 0 #6A453B;
  overflow-x: auto;
  display: flex;
  justify-content: center;
}

.gfm-markdown-body :deep(.mermaid-render-target) {
  width: 100%;
  display: flex;
  justify-content: center;
}

.gfm-markdown-body :deep(.mermaid-render-target svg) {
  max-width: 100%;
  height: auto;
}

.gfm-markdown-body :deep(.md-mermaid-error) {
  background-color: #F4EAE4;
  color: #8A3324;
  border: 2px solid #8A3324;
  border-radius: 8px;
  padding: 12px;
  font-size: 0.8rem;
  width: 100%;
  overflow-x: auto;
}
</style>
