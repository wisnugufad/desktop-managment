<template>
  <section class="retro-panel-card">
    <!-- Top Header: Bookshelf Title + Filter Toggle [ Active | Archived ] + [+ Add Book] -->
    <header class="retro-panel-header">
      <h2 class="retro-panel-title">Bookshelf</h2>

      <!-- Status Filter Pill: Active | Archived -->
      <div class="bookshelf-filter-pill" role="tablist">
        <button
          type="button"
          class="filter-tab-btn"
          :class="{ active: store.bookshelfFilter === 'active' }"
          @click="setFilter('active')"
        >
          Active ({{ store.activeBooksCount }})
        </button>
        <button
          type="button"
          class="filter-tab-btn"
          :class="{ active: store.bookshelfFilter === 'archived' }"
          @click="setFilter('archived')"
        >
          Archived ({{ store.archivedBooksCount }})
        </button>
      </div>

      <button type="button" class="retro-btn" @click="openCreateBookModal">
        + Add Book
      </button>
    </header>

    <!-- Wooden 3-Shelf Bookcase Frame -->
    <div class="bookcase-outer-frame">
      <div ref="cavityRef" class="bookcase-inner-cavity">
        <!-- 3 Wooden Shelves -->
        <div
          v-for="(shelfBooks, shelfIdx) in store.threeShelvesRows"
          :key="shelfIdx"
          class="wooden-shelf-tier"
        >
          <div class="shelf-books-row">
            <div
              v-for="book in shelfBooks"
              :key="book.id"
              class="upright-book-spine"
              :class="{
                'is-dragging': draggedBookId === book.id,
                'is-drop-target': dragOverBookId === book.id && draggedBookId !== book.id
              }"
              :style="{
                backgroundColor: book.color || '#1C477F',
                color: getAutoContrastText(book.color || '#1C477F')
              }"
              draggable="true"
              :title="`${book.title} — Drag to reorder, Click to open notes, Right-click to edit spine`"
              @click="store.openBookWorkspace(book.id)"
              @contextmenu.prevent="openEditBookModal(book)"
              @dragstart="onBookDragStart($event, book)"
              @dragover.prevent="onBookDragOver($event, book)"
              @dragenter.prevent="onBookDragEnter(book)"
              @dragleave="onBookDragLeave(book)"
              @drop.prevent="onBookDrop(book)"
              @dragend="onBookDragEnd"
            >
              <!-- Subtle Edit Spine gear button on hover -->
              <button
                type="button"
                class="spine-edit-trigger"
                :style="{ color: getAutoContrastText(book.color || '#1C477F') }"
                title="Edit Book Spine / Color / Archive"
                @click.stop="openEditBookModal(book)"
              >
                ⚙
              </button>

              <span class="spine-vertical-title">
                {{ book.title }}
              </span>
            </div>

            <!-- Empty state on top shelf if no books match filter -->
            <div
              v-if="shelfIdx === 0 && shelfBooks.length === 0"
              class="empty-shelf-placeholder"
            >
              <span>
                No {{ store.bookshelfFilter }} project books on this shelf.
              </span>
            </div>
          </div>

          <!-- Wooden Shelf Plank underneath each tier -->
          <div class="wooden-shelf-plank" />
        </div>
      </div>

      <!-- Bottom Retro Pagination Control: [ < | Shelf 1 / N | > ] -->
      <div class="shelf-pagination-wrapper">
        <div class="shelf-pagination-pill">
          <button
            type="button"
            class="shelf-page-arrow"
            :disabled="store.currentShelfPage <= 1"
            title="Previous Bookcase Page"
            @click="changePage(-1)"
          >
            &lt;
          </button>
          <span class="shelf-page-text">
            Shelf {{ store.currentShelfPage }} / {{ store.totalShelfPages }}
          </span>
          <button
            type="button"
            class="shelf-page-arrow"
            :disabled="store.currentShelfPage >= store.totalShelfPages"
            title="Next Bookcase Page"
            @click="changePage(1)"
          >
            &gt;
          </button>
        </div>
      </div>
    </div>

    <!-- Add / Edit Project Book Modal (Matches Concept CRUD Image Right Modal) -->
    <q-dialog v-model="modalOpen">
      <div class="retro-modal-card" style="max-width: 480px">
        <div class="row items-center justify-between q-mb-md">
          <h3 class="text-h6 text-weight-bolder q-my-none">
            {{ isEditing ? 'Add / Edit Project Book' : 'Add Project Book' }}
          </h3>
          <q-btn flat dense round icon="close" @click="modalOpen = false" />
        </div>

        <div class="retro-modal-inner q-pa-md q-mb-md">
          <div class="row no-wrap q-gutter-md items-stretch">
            <!-- Left Live Upright Book Spine Preview -->
            <div class="live-spine-preview-column">
              <div
                class="live-upright-spine"
                :style="{
                  backgroundColor: form.color || '#1C477F',
                  color: getAutoContrastText(form.color || '#1C477F')
                }"
              >
                <span class="live-spine-label">
                  {{ form.title || 'Project Delta' }}
                </span>
              </div>
            </div>

            <!-- Right Form Fields -->
            <div class="col" style="min-width: 0">
              <div class="q-mb-sm">
                <label class="retro-field-label">Title</label>
                <input
                  v-model="form.title"
                  type="text"
                  class="retro-input-box"
                  placeholder="e.g. Project Delta"
                />
              </div>

              <div class="q-mb-sm">
                <label class="retro-field-label">Description / Tag</label>
                <textarea
                  v-model="form.description"
                  rows="3"
                  class="retro-input-box"
                  placeholder="Core desktop architecture notes"
                />
              </div>

              <div class="q-mb-sm">
                <label class="retro-field-label">Shelf Status</label>
                <select v-model="form.status" class="retro-input-box">
                  <option value="active">Active Shelf</option>
                  <option value="archived">Archived Shelf</option>
                </select>
              </div>

              <!-- 5 Preset Color Swatches + Custom HEX Color Picker -->
              <ColorSwatchesPicker
                v-model="form.color"
                label="Preset Color Swatches"
              />
            </div>
          </div>
        </div>

        <!-- Modal Footer Actions -->
        <div class="row items-center justify-between">
          <div v-if="isEditing" class="row items-center q-gutter-xs">
            <button
              type="button"
              class="retro-btn"
              style="padding: 5px 10px; font-size: 0.78rem"
              @click="handleToggleArchive"
            >
              {{ form.status === 'archived' ? 'Restore to Active' : 'Archive Book' }}
            </button>
            <button
              type="button"
              class="retro-btn retro-btn-danger"
              style="padding: 5px 10px; font-size: 0.78rem"
              @click="handleDeletePermanent"
            >
              Delete
            </button>
          </div>
          <div v-else class="text-caption text-weight-bold" style="color: #6A453B">
            Creates folder in <code>notes/</code>
          </div>

          <div class="row items-center q-gutter-sm">
            <button
              type="button"
              class="retro-btn"
              @click="modalOpen = false"
            >
              Cancel
            </button>
            <button
              type="button"
              class="retro-btn retro-btn-navy"
              @click="handleSaveBook"
            >
              Save Book
            </button>
          </div>
        </div>
      </div>
    </q-dialog>
  </section>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useWorkspaceStore } from '../stores/useWorkspaceStore.js'
import { getAutoContrastText } from '../utils/palette.js'
import ColorSwatchesPicker from './ColorSwatchesPicker.vue'

const store = useWorkspaceStore()

const cavityRef = ref(null)
let resizeObserver = null

// Dynamically calculate how many upright books fit side-by-side in one shelf row
// so wide screens fill the entire shelf row before wrapping to the lower shelf!
const BOOK_SPINE_WIDTH = 38
const BOOK_SPINE_GAP = 4
const SHELF_HORIZONTAL_PADDING = 18

function recalculateShelfCapacity() {
  if (!cavityRef.value) return
  const innerWidth = cavityRef.value.clientWidth - SHELF_HORIZONTAL_PADDING
  if (innerWidth <= 0) return
  const fitCount = Math.max(
    4,
    Math.floor((innerWidth + BOOK_SPINE_GAP) / (BOOK_SPINE_WIDTH + BOOK_SPINE_GAP))
  )
  store.setBooksPerShelfRow(fitCount)
}

onMounted(() => {
  recalculateShelfCapacity()
  if (typeof ResizeObserver !== 'undefined' && cavityRef.value) {
    resizeObserver = new ResizeObserver(() => {
      recalculateShelfCapacity()
    })
    resizeObserver.observe(cavityRef.value)
  }
  window.addEventListener('resize', recalculateShelfCapacity)
})

onBeforeUnmount(() => {
  if (resizeObserver) resizeObserver.disconnect()
  window.removeEventListener('resize', recalculateShelfCapacity)
})

const modalOpen = ref(false)
const isEditing = ref(false)

// Drag and Drop Book Reordering State
const draggedBookId = ref(null)
const dragOverBookId = ref(null)

function onBookDragStart(event, book) {
  draggedBookId.value = book.id
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', book.id)
  }
}

function onBookDragOver(event, book) {
  if (!draggedBookId.value || draggedBookId.value === book.id) return
  dragOverBookId.value = book.id
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
}

function onBookDragEnter(book) {
  if (!draggedBookId.value || draggedBookId.value === book.id) return
  dragOverBookId.value = book.id
}

function onBookDragLeave(book) {
  if (dragOverBookId.value === book.id) {
    dragOverBookId.value = null
  }
}

async function onBookDrop(targetBook) {
  const fromId = draggedBookId.value
  const toId = targetBook?.id
  draggedBookId.value = null
  dragOverBookId.value = null
  if (fromId && toId && fromId !== toId) {
    await store.reorderBooks(fromId, toId)
  }
}

function onBookDragEnd() {
  draggedBookId.value = null
  dragOverBookId.value = null
}

const form = ref({
  id: null,
  title: '',
  description: '',
  color: '#1C477F',
  status: 'active'
})

function setFilter(status) {
  store.bookshelfFilter = status
  store.currentShelfPage = 1
}

function changePage(delta) {
  const next = store.currentShelfPage + delta
  if (next >= 1 && next <= store.totalShelfPages) {
    store.currentShelfPage = next
  }
}

function openCreateBookModal() {
  isEditing.value = false
  form.value = {
    id: null,
    title: '',
    description: '',
    color: '#1C477F',
    status: store.bookshelfFilter
  }
  modalOpen.value = true
}

function openEditBookModal(book) {
  isEditing.value = true
  form.value = {
    id: book.id,
    title: book.title,
    description: book.description || '',
    color: book.color || '#1C477F',
    status: book.status || 'active'
  }
  modalOpen.value = true
}

async function handleSaveBook() {
  if (!form.value.title || !form.value.title.trim()) return
  await store.saveProjectBook({
    ...form.value,
    title: form.value.title.trim()
  })
  modalOpen.value = false
}

async function handleToggleArchive() {
  if (!form.value.id) return
  await store.archiveOrDeleteBook(form.value.id, 'archive')
  modalOpen.value = false
}

async function handleDeletePermanent() {
  if (!form.value.id) return
  await store.archiveOrDeleteBook(form.value.id, 'delete')
  modalOpen.value = false
}
</script>

<style scoped>
/* Filter Pill: Active | Archived */
.bookshelf-filter-pill {
  display: inline-flex;
  border: 2px solid #3B231C;
  border-radius: 8px;
  overflow: hidden;
  background-color: #E9E2CE;
  box-shadow: 2px 2px 0 #6A453B;
}

.filter-tab-btn {
  border: none;
  background: transparent;
  color: #6A453B;
  font-size: 0.74rem;
  font-weight: 800;
  padding: 5px 10px;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.filter-tab-btn + .filter-tab-btn {
  border-left: 2px solid #3B231C;
}

.filter-tab-btn.active {
  background-color: #1C477F;
  color: #F6F2E6;
}

/* Wooden Bookcase Outer Frame */
.bookcase-outer-frame {
  flex: 1;
  min-height: 0;
  background: linear-gradient(180deg, #B57B4C 0%, #9E663A 100%);
  border: 2.5px solid #3B231C;
  border-radius: 12px;
  padding: 12px 12px 18px 12px;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.25);
}

.bookcase-inner-cavity {
  flex: 1;
  min-height: 0;
  background-color: #6A453B;
  border: 2.5px solid #3B231C;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}

.wooden-shelf-tier {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: linear-gradient(180deg, #56362D 0%, #6E493E 100%);
  position: relative;
}

.shelf-books-row {
  flex: 1;
  min-height: 0;
  padding: 10px 8px 0 8px;
  display: flex;
  align-items: flex-end;
  gap: 3px;
}

/* 100% Straight Upright Vertical Book Spine (90 degrees perpendicular) */
.upright-book-spine {
  width: 38px;
  height: 94%;
  border: 2.2px solid #2B1810;
  border-bottom: none;
  border-radius: 4px 4px 0 0;
  box-shadow: inset -3px 0 0 rgba(0, 0, 0, 0.14), 2px 0 3px rgba(0, 0, 0, 0.22);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  flex-shrink: 0;
  transition: transform 0.14s ease, filter 0.14s ease;
  user-select: none;
}

.upright-book-spine:hover {
  transform: translateY(-5px);
  filter: brightness(1.06);
  z-index: 2;
}

.upright-book-spine.is-dragging {
  opacity: 0.45;
  transform: scale(0.95);
  cursor: grabbing;
}

.upright-book-spine.is-drop-target {
  box-shadow: -3px 0 0 #E9E2CE, -6px 0 0 #1C477F, inset -3px 0 0 rgba(0, 0, 0, 0.14);
  transform: translateY(-6px);
  z-index: 3;
}

.spine-vertical-title {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-size: 0.76rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  max-height: 82%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.spine-edit-trigger {
  position: absolute;
  top: 3px;
  right: 2px;
  background: transparent;
  border: none;
  font-size: 0.68rem;
  opacity: 0;
  cursor: pointer;
  padding: 1px 3px;
  line-height: 1;
  transition: opacity 0.12s ease;
}

.upright-book-spine:hover .spine-edit-trigger {
  opacity: 0.85;
}

.wooden-shelf-plank {
  height: 13px;
  background: linear-gradient(180deg, #C78C59 0%, #9E663A 100%);
  border-top: 2.2px solid #2B1810;
  border-bottom: 2.2px solid #2B1810;
  flex-shrink: 0;
}

.wooden-shelf-tier:last-child .wooden-shelf-plank {
  border-bottom: none;
}

.empty-shelf-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #E9E2CE;
  font-size: 0.82rem;
  font-weight: 700;
  opacity: 0.8;
}

/* Bottom Shelf Pagination Bar: [ < | Shelf 1 / 2 | > ] */
.shelf-pagination-wrapper {
  position: absolute;
  bottom: -6px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
}

.shelf-pagination-pill {
  display: inline-flex;
  align-items: center;
  background-color: #E9E2CE;
  border: 2.3px solid #3B231C;
  border-radius: 8px;
  box-shadow: 2px 3px 0 #4A2E25;
  overflow: hidden;
}

.shelf-page-arrow {
  background-color: #CEAA7A;
  color: #2B1810;
  border: none;
  font-size: 0.88rem;
  font-weight: 900;
  padding: 4px 10px;
  cursor: pointer;
}

.shelf-page-arrow:hover:not(:disabled) {
  background-color: #7399BD;
}

.shelf-page-arrow:disabled {
  opacity: 0.5;
  cursor: default;
}

.shelf-page-text {
  padding: 4px 14px;
  font-size: 0.78rem;
  font-weight: 800;
  color: #2B1810;
  border-left: 2px solid #3B231C;
  border-right: 2px solid #3B231C;
  white-space: nowrap;
}

/* Modal Live Upright Book Spine Preview */
.retro-modal-inner {
  border: 2px solid #3B231C;
  border-radius: 12px;
  background-color: #EFE9D8;
}

.live-spine-preview-column {
  width: 74px;
  display: flex;
  align-items: stretch;
  justify-content: center;
  flex-shrink: 0;
}

.live-upright-spine {
  width: 64px;
  min-height: 250px;
  border: 2.5px solid #2B1810;
  border-radius: 10px;
  box-shadow: -5px 5px 0 #6A453B, inset -5px 0 0 rgba(0, 0, 0, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 4px;
}

.live-spine-label {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-size: 1.05rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-align: center;
  max-height: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
