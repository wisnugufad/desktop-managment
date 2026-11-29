<template>
  <section class="retro-panel-card">
    <!-- Top Header -->
    <header class="retro-panel-header">
      <h2 class="retro-panel-title">Room Wall</h2>

      <button type="button" class="retro-btn" @click="openCreateModal">
        + Add Note
      </button>
    </header>

    <!-- Cork / Wall Inner Board -->
    <div class="retro-inner-board wall-board-surface">
      <div v-if="store.stickyNotes.length === 0" class="empty-wall-state">
        <p class="text-weight-bold q-mb-xs">No sticky notes on your wall yet.</p>
        <button type="button" class="retro-btn" @click="openCreateModal">
          + Pin First Sticky Note
        </button>
      </div>

      <div v-else class="sticky-notes-grid">
        <article
          v-for="note in store.stickyNotes"
          :key="note.id"
          class="sticky-note-card"
          :style="{
            backgroundColor: note.color || '#CEAA7A',
            color: getAutoContrastText(note.color || '#CEAA7A')
          }"
          @click="openEditModal(note)"
        >
          <!-- Subtle header / title if items don't match title -->
          <div class="sticky-card-top">
            <span class="sticky-title-text">{{ note.title }}</span>
            <q-icon
              name="edit"
              size="14px"
              class="sticky-edit-hint"
            />
          </div>

          <!-- Interactive Checklist Items -->
          <ul class="sticky-items-list" @click.stop>
            <li
              v-for="item in (note.items || [])"
              :key="item.id"
              class="sticky-item-row"
              @click="store.toggleStickyCheckItem(note, item.id)"
            >
              <span
                class="retro-checkbox"
                :class="{ checked: item.done }"
                :style="{
                  borderColor: getAutoContrastText(note.color || '#CEAA7A'),
                  backgroundColor: item.done ? getAutoContrastText(note.color || '#CEAA7A') : 'transparent'
                }"
              >
                <q-icon
                  v-if="item.done"
                  name="check"
                  size="11px"
                  :style="{ color: note.color || '#CEAA7A' }"
                />
              </span>
              <span class="sticky-item-label" :class="{ done: item.done }">
                {{ item.text }}
              </span>
            </li>
          </ul>

          <!-- Bottom Category Tag & Optional Book Reference Badge -->
          <div class="sticky-card-footer">
            <span
              class="sticky-tag-pill"
              :style="{
                backgroundColor: getAutoContrastSubtle(note.color || '#CEAA7A'),
                color: getAutoContrastText(note.color || '#CEAA7A')
              }"
            >
              {{ note.tag || 'General' }}
            </span>

            <span
              v-if="getLinkedBookTitle(note.linked_book_id)"
              class="sticky-book-ref"
              :style="{ color: getAutoContrastText(note.color || '#CEAA7A') }"
              :title="`Linked to book: ${getLinkedBookTitle(note.linked_book_id)}`"
            >
              <q-icon name="menu_book" size="12px" />
            </span>
          </div>
        </article>
      </div>
    </div>

    <!-- Add / Edit Sticky Note Modal (Matches Concept CRUD Image Left Modal) -->
    <q-dialog v-model="modalOpen">
      <div class="retro-modal-card" style="max-width: 440px">
        <div class="row items-center justify-between q-mb-md">
          <h3 class="text-h6 text-weight-bolder q-my-none">
            {{ isEditing ? 'Edit Sticky Note' : 'Add Sticky Note' }}
          </h3>
          <q-btn flat dense round icon="close" @click="modalOpen = false" />
        </div>

        <div class="retro-modal-inner q-pa-md q-mb-md">
          <div class="q-mb-sm">
            <label class="retro-field-label">Title</label>
            <input
              v-model="form.title"
              type="text"
              class="retro-input-box"
              placeholder="e.g. API Sync"
            />
          </div>

          <div class="row q-col-gutter-sm q-mb-sm">
            <div class="col-6">
              <label class="retro-field-label">Tag</label>
              <input
                v-model="form.tag"
                type="text"
                class="retro-input-box"
                placeholder="e.g. Dev, Design, Urgent"
              />
            </div>
            <div class="col-6">
              <label class="retro-field-label">Linked Project Book</label>
              <select v-model="form.linked_book_id" class="retro-input-box">
                <option :value="null">— None —</option>
                <option
                  v-for="book in store.projectBooks"
                  :key="book.id"
                  :value="book.id"
                >
                  {{ book.title }}
                </option>
              </select>
            </div>
          </div>

          <!-- Checklist items editor -->
          <div class="q-mb-md">
            <label class="retro-field-label">Checklist Items</label>
            <div
              v-for="(item, idx) in form.items"
              :key="item.id"
              class="row items-center no-wrap q-gutter-xs q-mb-xs"
            >
              <input
                v-model="item.done"
                type="checkbox"
                class="modal-native-check"
              />
              <input
                v-model="item.text"
                type="text"
                class="retro-input-box"
                style="padding: 5px 9px; font-size: 0.85rem"
                placeholder="Task item..."
                @keyup.enter="addCheckItem"
              />
              <button
                type="button"
                class="remove-item-btn"
                title="Remove item"
                @click="removeCheckItem(idx)"
              >
                ✕
              </button>
            </div>
            <button
              type="button"
              class="retro-btn q-mt-xs"
              style="padding: 4px 11px; font-size: 0.8rem"
              @click="addCheckItem"
            >
              + Add Item
            </button>
          </div>

          <!-- 5 Preset Swatches (Palette 144) + Custom HEX Color Picker -->
          <ColorSwatchesPicker
            v-model="form.color"
            label="Color"
          />
        </div>

        <!-- Modal Footer Actions -->
        <div class="row items-center justify-between">
          <div>
            <button
              v-if="isEditing"
              type="button"
              class="retro-btn retro-btn-danger"
              @click="handleDelete"
            >
              Delete Note
            </button>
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
              @click="handleSave"
            >
              Save Note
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
import { getAutoContrastText, getAutoContrastSubtle } from '../utils/palette.js'
import ColorSwatchesPicker from './ColorSwatchesPicker.vue'

defineEmits(['open-settings'])

const store = useWorkspaceStore()
const modalOpen = ref(false)
const isEditing = ref(false)

// Live Digital Clock state
const clockTime = ref('00:00:00')
const clockDayStr = ref('')
let clockTimer = null

function updateDigitalClock() {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  clockTime.value = `${hh}:${mm}:${ss}`
  clockDayStr.value = now.toLocaleDateString('en-US', {
    weekday: 'short',
    day: '2-digit',
    month: 'short'
  })
}

onMounted(() => {
  updateDigitalClock()
  clockTimer = setInterval(updateDigitalClock, 1000)
})

onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer)
})

const form = ref({
  id: null,
  title: '',
  tag: 'Design',
  color: '#CEAA7A',
  linked_book_id: null,
  items: []
})

function getLinkedBookTitle(bookId) {
  if (!bookId) return null
  const b = store.projectBooks.find((x) => x.id === bookId)
  return b ? b.title : null
}

function openCreateModal() {
  isEditing.value = false
  form.value = {
    id: null,
    title: '',
    tag: 'General',
    color: '#CEAA7A',
    linked_book_id: null,
    items: [
      { id: `item-${Date.now()}-1`, text: '', done: false }
    ]
  }
  modalOpen.value = true
}

function openEditModal(note) {
  isEditing.value = true
  form.value = {
    id: note.id,
    title: note.title,
    tag: note.tag || 'General',
    color: note.color || '#CEAA7A',
    linked_book_id: note.linked_book_id || null,
    items: (note.items || []).map((i) => ({ ...i }))
  }
  modalOpen.value = true
}

function addCheckItem() {
  form.value.items.push({
    id: `item-${Date.now()}-${form.value.items.length}`,
    text: '',
    done: false
  })
}

function removeCheckItem(idx) {
  form.value.items.splice(idx, 1)
}

async function handleSave() {
  const cleanItems = form.value.items.filter((i) => i.text && i.text.trim().length > 0)
  const fallbackTitle = form.value.title.trim() || cleanItems[0]?.text || 'Sticky Note'
  await store.saveStickyNote({
    ...form.value,
    title: fallbackTitle,
    items: cleanItems
  })
  modalOpen.value = false
}

async function handleDelete() {
  if (!form.value.id) return
  await store.deleteStickyNote(form.value.id)
  modalOpen.value = false
}
</script>

<style scoped>
.retro-digital-clock {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  background-color: #1C477F;
  color: #F6F2E6;
  border: 2px solid #3B231C;
  border-radius: 9px;
  padding: 4px 11px;
  box-shadow: 2px 2.5px 0 #6A453B;
  user-select: none;
}

.clock-time-digits {
  font-size: 0.92rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #F6F2E6;
}

.clock-date-sub {
  font-size: 0.7rem;
  font-weight: 700;
  color: #CEAA7A;
  border-left: 1.5px solid rgba(233, 226, 206, 0.35);
  padding-left: 7px;
  white-space: nowrap;
}

.vault-gear-btn {
  background: transparent;
  border: 2px solid transparent;
  border-radius: 8px;
  color: #6A453B;
  cursor: pointer;
  padding: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.vault-gear-btn:hover {
  background-color: #DFD5BC;
  border-color: #3B231C;
  color: #3B231C;
}

.wall-board-surface {
  padding: 18px;
}

.sticky-notes-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.sticky-note-card {
  border: 2.3px solid #3B231C;
  border-radius: 5px;
  box-shadow: -5px 6px 0px #6A453B;
  padding: 12px 13px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 146px;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.sticky-note-card:hover {
  transform: translateY(-2px);
  box-shadow: -6px 8px 0px #4D3028;
}

.sticky-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  border-bottom: 1.5px dashed rgba(59, 35, 28, 0.22);
  padding-bottom: 4px;
}

.sticky-title-text {
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.01em;
  opacity: 0.88;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sticky-edit-hint {
  opacity: 0.45;
}

.sticky-note-card:hover .sticky-edit-hint {
  opacity: 0.95;
}

.sticky-items-list {
  list-style: none;
  padding: 0;
  margin: 0 0 10px 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sticky-item-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.86rem;
  font-weight: 600;
  line-height: 1.25;
}

.retro-checkbox {
  width: 15px;
  height: 15px;
  border: 2px solid currentColor;
  border-radius: 3.5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sticky-item-label {
  word-break: break-word;
}

.sticky-item-label.done {
  text-decoration: line-through;
  opacity: 0.72;
}

.sticky-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
}

.sticky-tag-pill {
  font-size: 0.73rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
}

.sticky-book-ref {
  opacity: 0.85;
  display: inline-flex;
  align-items: center;
}

.retro-modal-inner {
  border: 2px solid #3B231C;
  border-radius: 12px;
  background-color: #EFE9D8;
}

.modal-native-check {
  width: 17px;
  height: 17px;
  accent-color: #1C477F;
  cursor: pointer;
}

.remove-item-btn {
  background: transparent;
  border: none;
  color: #6A453B;
  font-weight: 800;
  cursor: pointer;
  padding: 4px 6px;
}

.remove-item-btn:hover {
  color: #8A3324;
}

.empty-wall-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  opacity: 0.85;
}
</style>
