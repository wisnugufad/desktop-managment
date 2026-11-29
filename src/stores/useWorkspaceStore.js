import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const LOCAL_FALLBACK_KEY = 'desktop_management_vault_cache_v1'

export const useWorkspaceStore = defineStore('workspace', () => {
  const loading = ref(false)
  const error = ref(null)

  const storageInfo = ref({
    storage_root: './vault-data',
    default_root: './vault-data',
    config_path: './.vault-bootstrap.json',
    db_path: './vault-data/app.db',
    auto_start: false,
    is_custom: false,
    platform: 'linux'
  })

  const stickyNotes = ref([])
  const agendas = ref([])
  const projectBooks = ref([])
  const notesIndex = ref([])

  // Bookshelf Filter & Pagination state (Dynamic booksPerShelfRow based on actual shelf width)
  const bookshelfFilter = ref('active') // 'active' | 'archived'
  const bookshelfSearch = ref('')
  const currentShelfPage = ref(1)
  const booksPerShelfRow = ref(9) // Dynamically updated via ResizeObserver in ProjectBookshelfPanel
  const shelvesPerBookcase = 3 // 3 rows per bookcase

  function setBooksPerShelfRow(count) {
    const safeCount = Math.max(3, Math.min(40, Math.floor(count) || 9))
    if (booksPerShelfRow.value !== safeCount) {
      booksPerShelfRow.value = safeCount
      if (currentShelfPage.value > totalShelfPages.value) {
        currentShelfPage.value = totalShelfPages.value
      }
    }
  }

  // Active opened Project Book for the Markdown Notes Workspace
  const activeBookId = ref(null)
  const activeBookPages = ref([])
  const activePageId = ref(null)

  function applyState(data) {
    if (!data) return
    if (data.storageInfo) storageInfo.value = data.storageInfo
    if (Array.isArray(data.stickyNotes)) stickyNotes.value = data.stickyNotes
    if (Array.isArray(data.agendas)) agendas.value = data.agendas
    if (Array.isArray(data.projectBooks)) projectBooks.value = data.projectBooks
    if (Array.isArray(data.notesIndex)) notesIndex.value = data.notesIndex
    try {
      localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(data))
    } catch {
      // Ignore storage quota errors
    }
  }

  async function fetchWorkspaceState() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/vault/state')
      if (!res.ok) throw new Error('Failed to load SQLite vault state')
      const data = await res.json()
      applyState(data)
    } catch (err) {
      error.value = err.message
      const cached = localStorage.getItem(LOCAL_FALLBACK_KEY)
      if (cached) {
        try {
          applyState(JSON.parse(cached))
        } catch {
          // Ignore
        }
      }
    } finally {
      loading.value = false
    }
  }

  // --- Sticky Notes CRUD ---
  async function saveStickyNote(notePayload) {
    const res = await fetch('/api/vault/sticky-notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notePayload)
    })
    const data = await res.json()
    applyState(data)
  }

  async function toggleStickyCheckItem(note, itemId) {
    const updatedItems = (note.items || []).map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    )
    await saveStickyNote({
      ...note,
      items: updatedItems
    })
  }

  async function deleteStickyNote(noteId) {
    const res = await fetch(`/api/vault/sticky-notes?id=${encodeURIComponent(noteId)}`, {
      method: 'DELETE'
    })
    const data = await res.json()
    applyState(data)
  }

  // --- Calendar Agendas CRUD ---
  async function saveAgenda(agendaPayload) {
    const res = await fetch('/api/vault/agendas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(agendaPayload)
    })
    const data = await res.json()
    applyState(data)
  }

  async function deleteAgenda(agendaId) {
    const res = await fetch(`/api/vault/agendas?id=${encodeURIComponent(agendaId)}`, {
      method: 'DELETE'
    })
    const data = await res.json()
    applyState(data)
  }

  // --- Project Books CRUD ---
  async function saveProjectBook(bookPayload) {
    const res = await fetch('/api/vault/books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookPayload)
    })
    const data = await res.json()
    applyState(data)
  }

  async function archiveOrDeleteBook(bookId, mode = 'archive') {
    const res = await fetch(
      `/api/vault/books?id=${encodeURIComponent(bookId)}&mode=${encodeURIComponent(mode)}`,
      { method: 'DELETE' }
    )
    const data = await res.json()
    applyState(data)
    if (activeBookId.value === bookId && mode === 'delete') {
      closeBookWorkspace()
    }
  }

  async function reorderBooks(draggedBookId, targetBookId) {
    if (!draggedBookId || !targetBookId || draggedBookId === targetBookId) return

    const currentList = [...projectBooks.value]
    const fromIdx = currentList.findIndex((b) => b.id === draggedBookId)
    const toIdx = currentList.findIndex((b) => b.id === targetBookId)
    if (fromIdx === -1 || toIdx === -1) return

    const [moved] = currentList.splice(fromIdx, 1)
    currentList.splice(toIdx, 0, moved)

    // Optimistic UI update so drag & drop feels instant
    projectBooks.value = currentList.map((b, idx) => ({ ...b, sort_order: idx }))

    try {
      const res = await fetch('/api/vault/books/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderedIds: projectBooks.value.map((b) => b.id)
        })
      })
      if (res.ok) {
        const data = await res.json()
        applyState(data)
      }
    } catch {
      // Keep local optimistic state if offline
    }
  }

  // --- Inside Project Book: Markdown Pages (.md) ---
  async function openBookWorkspace(bookId) {
    activeBookId.value = bookId
    const res = await fetch(`/api/vault/book-pages?bookId=${encodeURIComponent(bookId)}`)
    if (res.ok) {
      const data = await res.json()
      activeBookPages.value = data.pages || []
      activePageId.value = activeBookPages.value[0]?.id || null
    }
  }

  function closeBookWorkspace() {
    activeBookId.value = null
    activeBookPages.value = []
    activePageId.value = null
  }

  async function saveMarkdownPage(pagePayload) {
    const res = await fetch('/api/vault/book-pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pagePayload)
    })
    const data = await res.json()
    if (data.state) applyState(data.state)
    if (data.bookData) {
      activeBookPages.value = data.bookData.pages || []
      if (!activePageId.value || !activeBookPages.value.some((p) => p.id === activePageId.value)) {
        activePageId.value = activeBookPages.value[activeBookPages.value.length - 1]?.id || null
      }
    }
  }

  async function deleteMarkdownPage(pageId) {
    const res = await fetch(`/api/vault/book-pages?id=${encodeURIComponent(pageId)}`, {
      method: 'DELETE'
    })
    const data = await res.json()
    if (data.state) applyState(data.state)
    if (data.bookData) {
      activeBookPages.value = data.bookData.pages || []
      activePageId.value = activeBookPages.value[0]?.id || null
    }
  }

  // --- Vault Storage Location Settings ---
  async function updateVaultSettings(payload) {
    const res = await fetch('/api/vault/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    const data = await res.json()
    applyState(data)
  }

  async function pickNativeVaultFolder() {
    const res = await fetch('/api/vault/pick-folder', { method: 'POST' })
    const data = await res.json()
    return data.picked_path || null
  }

  // --- Computed Getters for Bookshelf Filter & Pagination ---
  const activeBooksCount = computed(
    () => projectBooks.value.filter((b) => (b.status || 'active') === 'active').length
  )
  const archivedBooksCount = computed(
    () => projectBooks.value.filter((b) => b.status === 'archived').length
  )

  const filteredBooks = computed(() => {
    const query = bookshelfSearch.value.trim().toLowerCase()
    return projectBooks.value.filter((b) => {
      const statusMatch = (b.status || 'active') === bookshelfFilter.value
      if (!statusMatch) return false
      if (!query) return true
      return (
        b.title.toLowerCase().includes(query) ||
        (b.description && b.description.toLowerCase().includes(query))
      )
    })
  })

  const maxBooksPerPage = computed(() => booksPerShelfRow.value * shelvesPerBookcase)

  const totalShelfPages = computed(() =>
    Math.max(1, Math.ceil(filteredBooks.value.length / maxBooksPerPage.value))
  )

  const paginatedBooksForCurrentBookcase = computed(() => {
    const safePage = Math.min(Math.max(1, currentShelfPage.value), totalShelfPages.value)
    const start = (safePage - 1) * maxBooksPerPage.value
    return filteredBooks.value.slice(start, start + maxBooksPerPage.value)
  })

  // Distribute books into 3 wooden shelves (Top, Middle, Bottom) dynamically based on booksPerShelfRow
  const threeShelvesRows = computed(() => {
    const list = paginatedBooksForCurrentBookcase.value
    const cap = booksPerShelfRow.value
    const row1 = list.slice(0, cap)
    const row2 = list.slice(cap, cap * 2)
    const row3 = list.slice(cap * 2, cap * 3)
    return [row1, row2, row3]
  })

  const activeBook = computed(() =>
    projectBooks.value.find((b) => b.id === activeBookId.value) || null
  )

  return {
    loading,
    error,
    storageInfo,
    stickyNotes,
    agendas,
    projectBooks,
    notesIndex,
    bookshelfFilter,
    bookshelfSearch,
    currentShelfPage,
    booksPerShelfRow,
    setBooksPerShelfRow,
    shelvesPerBookcase,
    maxBooksPerPage,
    activeBooksCount,
    archivedBooksCount,
    filteredBooks,
    totalShelfPages,
    threeShelvesRows,
    activeBookId,
    activeBook,
    activeBookPages,
    activePageId,
    fetchWorkspaceState,
    saveStickyNote,
    toggleStickyCheckItem,
    deleteStickyNote,
    saveAgenda,
    deleteAgenda,
    saveProjectBook,
    archiveOrDeleteBook,
    reorderBooks,
    openBookWorkspace,
    closeBookWorkspace,
    saveMarkdownPage,
    deleteMarkdownPage,
    updateVaultSettings,
    pickNativeVaultFolder
  }
})
