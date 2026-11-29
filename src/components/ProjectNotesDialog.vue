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

      <!-- Right Main Markdown Editor & Reader -->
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
            <button type="button" class="toolbar-chip-btn" @click="linkModalOpen = true">
              Link to To-Do/Agenda
            </button>
            <button
              type="button"
              class="toolbar-chip-btn"
              :class="{ 'active-mode': viewMode === 'split' }"
              @click="toggleViewMode"
            >
              {{ viewMode === 'preview' ? 'Edit Raw .md' : 'Rendered View' }}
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
          <!-- Split or Raw Edit Mode -->
          <div v-if="viewMode === 'edit'" class="editor-split-container">
            <textarea
              ref="textareaRef"
              v-model="draftContent"
              class="raw-markdown-textarea mono-text"
              placeholder="Write your Markdown notes here..."
              @keydown.ctrl.s.prevent="saveCurrentPage"
            />
            <div class="rendered-markdown-pane">
              <div
                v-for="(block, idx) in parsedBlocks"
                :key="idx"
              >
                <h1 v-if="block.type === 'h1'" class="md-h1">{{ block.text }}</h1>
                <h2 v-else-if="block.type === 'h2'" class="md-h2">{{ block.text }}</h2>
                <blockquote v-else-if="block.type === 'quote'" class="md-quote">{{ block.text }}</blockquote>
                <pre v-else-if="block.type === 'code'" class="md-code-block mono-text"><code>{{ block.text }}</code></pre>
                <div
                  v-else-if="block.type === 'check'"
                  class="md-check-row"
                  @click="toggleMarkdownCheckLine(block.lineIndex)"
                >
                  <span class="md-check-box" :class="{ checked: block.done }">
                    <q-icon v-if="block.done" name="check" size="13px" />
                  </span>
                  <span class="md-check-text" :class="{ done: block.done }">{{ block.text }}</span>
                </div>
                <p v-else-if="block.type === 'p'" class="md-paragraph">{{ block.text }}</p>
              </div>
            </div>
          </div>

          <!-- Clean Interactive Reader + Quick Edit Mode (Matches Concept Book Notes Image) -->
          <div v-else class="rendered-markdown-full">
            <div
              v-for="(block, idx) in parsedBlocks"
              :key="idx"
            >
              <h1 v-if="block.type === 'h1'" class="md-h1">{{ block.text }}</h1>
              <h2 v-else-if="block.type === 'h2'" class="md-h2">{{ block.text }}</h2>
              <blockquote v-else-if="block.type === 'quote'" class="md-quote">{{ block.text }}</blockquote>
              <pre v-else-if="block.type === 'code'" class="md-code-block mono-text"><code>{{ block.text }}</code></pre>
              <div
                v-else-if="block.type === 'check'"
                class="md-check-row"
                @click="toggleMarkdownCheckLine(block.lineIndex)"
              >
                <span class="md-check-box" :class="{ checked: block.done }">
                  <q-icon v-if="block.done" name="check" size="14px" />
                </span>
                <span class="md-check-text" :class="{ done: block.done }">{{ block.text }}</span>
              </div>
              <p v-else-if="block.type === 'p'" class="md-paragraph">{{ block.text }}</p>
            </div>
          </div>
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
import { ref, computed, watch } from 'vue'
import { useWorkspaceStore } from '../stores/useWorkspaceStore.js'
import { getAutoContrastText } from '../utils/palette.js'

const store = useWorkspaceStore()

const draftContent = ref('')
const viewMode = ref('preview') // 'preview' | 'edit'
const saveStatusText = ref('')
const textareaRef = ref(null)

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

watch(
  currentPage,
  (page) => {
    draftContent.value = page ? page.content : ''
  },
  { immediate: true }
)

function selectPage(page) {
  store.activePageId = page.id
}

function toggleViewMode() {
  viewMode.value = viewMode.value === 'preview' ? 'edit' : 'preview'
}

// Parse Markdown into structured blocks so interactive checklists & code blocks match the concept image
const parsedBlocks = computed(() => {
  const lines = (draftContent.value || '').split('\n')
  const blocks = []
  let inCode = false
  let codeLines = []

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        blocks.push({ type: 'code', text: codeLines.join('\n') })
        codeLines = []
        inCode = false
      } else {
        inCode = true
      }
      return
    }

    if (inCode) {
      codeLines.push(line)
      return
    }

    const trimmed = line.trim()
    if (!trimmed) return

    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h1', text: trimmed.slice(2).replace(/\*\*/g, '') })
    } else if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(3).replace(/\*\*/g, '') })
    } else if (trimmed.startsWith('> ')) {
      blocks.push({ type: 'quote', text: trimmed.slice(2).replace(/\*\*/g, '') })
    } else if (/^-\s*\[([ xX])\]\s+/.test(trimmed)) {
      const match = trimmed.match(/^-\s*\[([ xX])\]\s+(.*)$/)
      blocks.push({
        type: 'check',
        done: match[1].toLowerCase() === 'x',
        text: match[2].replace(/\*\*/g, ''),
        lineIndex: idx
      })
    } else {
      blocks.push({
        type: 'p',
        text: trimmed.replace(/\*\*/g, '')
      })
    }
  })

  if (inCode && codeLines.length > 0) {
    blocks.push({ type: 'code', text: codeLines.join('\n') })
  }

  return blocks
})

async function toggleMarkdownCheckLine(lineIndex) {
  const lines = (draftContent.value || '').split('\n')
  const target = lines[lineIndex]
  if (!target) return
  if (/^(\s*-\s*\[)[ xX](\]\s+.*)$/.test(target)) {
    const isChecked = /^(\s*-\s*\[)[xX](\]\s+.*)$/.test(target)
    lines[lineIndex] = target.replace(/^(\s*-\s*\[)[ xX](\]\s+.*)$/, `$1${isChecked ? ' ' : 'x'}$2`)
    draftContent.value = lines.join('\n')
    await saveCurrentPage()
  }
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

.md-h1 {
  font-size: 1.75rem;
  font-weight: 900;
  color: #2B1810;
  margin: 0 0 12px 0;
  letter-spacing: -0.02em;
}

.md-h2 {
  font-size: 1.2rem;
  font-weight: 800;
  color: #3B231C;
  margin: 18px 0 8px 0;
}

.md-paragraph {
  font-size: 0.98rem;
  line-height: 1.55;
  color: #2B1B15;
  margin: 0 0 14px 0;
  font-weight: 500;
}

.md-quote {
  margin: 0 0 14px 0;
  padding: 10px 14px;
  background-color: #EAE2CE;
  border-left: 4px solid #1C477F;
  border-radius: 6px;
  font-weight: 600;
}

.md-code-block {
  background-color: #6A453B;
  color: #F6F2E6;
  border: 2.2px solid #2B1810;
  border-radius: 10px;
  padding: 14px 18px;
  font-size: 0.92rem;
  margin: 14px 0 18px 0;
  overflow-x: auto;
}

.md-check-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  cursor: pointer;
  user-select: none;
}

.md-check-box {
  width: 20px;
  height: 20px;
  border: 2px solid #2B1810;
  border-radius: 5px;
  background-color: #CEAA7A;
  color: #2B1810;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.md-check-text {
  font-size: 0.98rem;
  font-weight: 600;
  color: #2B1810;
}

.md-check-text.done {
  text-decoration: line-through;
  opacity: 0.75;
}

.retro-modal-inner {
  border: 2px solid #3B231C;
  border-radius: 12px;
  background-color: #EFE9D8;
}
</style>
