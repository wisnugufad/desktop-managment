<template>
  <section class="retro-panel-card">
    <!-- Top Header -->
    <header class="retro-panel-header">
      <h2 class="retro-panel-title">Calendar</h2>

      <div class="calendar-nav-bar">
        <button
          type="button"
          class="cal-nav-arrow"
          title="Previous Month"
          @click="changeMonth(-1)"
        >
          ‹
        </button>
        <span class="cal-month-label">{{ monthYearLabel }}</span>
        <button
          type="button"
          class="cal-nav-arrow"
          title="Next Month"
          @click="changeMonth(1)"
        >
          ›
        </button>
      </div>
    </header>

    <!-- Calendar Grid Container -->
    <div class="calendar-grid-wrapper">
      <!-- Weekday Header -->
      <div class="calendar-weekdays">
        <div
          v-for="dayName in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']"
          :key="dayName"
          class="weekday-cell"
        >
          {{ dayName }}
        </div>
      </div>

      <!-- 5 or 6 Week Rows Grid -->
      <div class="calendar-days-grid">
        <div
          v-for="cell in calendarCells"
          :key="cell.dateStr"
          class="calendar-day-cell"
          :class="{
            'other-month': !cell.isCurrentMonth,
            'is-highlighted': cell.dateStr === highlightedDateStr
          }"
          @click="openDateModal(cell.dateStr)"
        >
          <div class="day-number-row">
            <span
              class="day-number-circle"
              :class="{ active: cell.dateStr === highlightedDateStr }"
            >
              {{ cell.dayNumber }}
            </span>
          </div>

          <div class="day-events-stack">
            <div
              v-for="ev in cell.events"
              :key="ev.id"
              class="event-pill-badge"
              :style="{
                backgroundColor: ev.color || '#1C477F',
                color: getAutoContrastText(ev.color || '#1C477F')
              }"
              :title="`${ev.time} - ${ev.title}`"
              @click.stop="openDateModal(cell.dateStr, ev)"
            >
              {{ ev.title }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Manage Date Agenda Modal (Matches Concept CRUD Image Center Modal) -->
    <q-dialog v-model="modalOpen">
      <div class="retro-modal-card" style="max-width: 460px">
        <div class="row items-start justify-between q-mb-sm">
          <div>
            <h3 class="text-h6 text-weight-bolder q-my-none">
              Manage Date Agenda
            </h3>
            <div class="text-subtitle2 text-weight-bold" style="color: #6A453B">
              {{ formattedSelectedDate }}
            </div>
          </div>
          <q-btn flat dense round icon="close" @click="modalOpen = false" />
        </div>

        <div class="retro-modal-inner q-pa-md q-mb-md">
          <!-- Existing Events on Selected Date -->
          <div v-if="eventsForSelectedDate.length > 0" class="existing-events-list q-mb-md">
            <div
              v-for="ev in eventsForSelectedDate"
              :key="ev.id"
              class="existing-event-row"
            >
              <span
                class="event-color-dot"
                :style="{ backgroundColor: ev.color || '#1C477F' }"
              />
              <span
                class="event-time-chip"
                :style="{
                  backgroundColor: ev.color || '#7399BD',
                  color: getAutoContrastText(ev.color || '#7399BD')
                }"
              >
                {{ ev.time }}
              </span>
              <span class="event-row-title">{{ ev.title }}</span>

              <div class="row items-center no-wrap q-gutter-xs q-ml-auto">
                <button
                  type="button"
                  class="icon-action-btn"
                  title="Edit Agenda"
                  @click="populateFormForEdit(ev)"
                >
                  <q-icon name="edit" size="16px" />
                </button>
                <button
                  type="button"
                  class="icon-action-btn danger"
                  title="Delete Agenda"
                  @click="handleDeleteAgenda(ev.id)"
                >
                  <q-icon name="delete_outline" size="17px" />
                </button>
              </div>
            </div>
          </div>
          <div v-else class="text-caption text-weight-bold q-mb-sm" style="color: #6A453B">
            No scheduled events on this date yet. Add one below:
          </div>

          <hr class="retro-divider q-my-sm" />

          <!-- Add / Edit Agenda Form -->
          <div class="text-subtitle1 text-weight-bolder q-mb-xs">
            {{ form.id ? 'Edit Agenda' : 'Add / Edit Agenda' }}
          </div>

          <div class="row q-col-gutter-sm q-mb-sm">
            <div class="col-7">
              <label class="retro-field-label">Event Title</label>
              <input
                v-model="form.title"
                type="text"
                class="retro-input-box"
                placeholder="e.g. Client Call"
              />
            </div>
            <div class="col-5">
              <label class="retro-field-label">Time</label>
              <input
                v-model="form.time"
                type="text"
                class="retro-input-box"
                placeholder="e.g. 10:00 AM"
              />
            </div>
          </div>

          <div class="q-mb-sm">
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

          <!-- Color Swatches + Custom Color Picker -->
          <ColorSwatchesPicker
            v-model="form.color"
            label="Color Swatches"
          />
        </div>

        <!-- Modal Footer -->
        <div class="row items-center justify-between">
          <div>
            <button
              v-if="form.id"
              type="button"
              class="retro-btn retro-btn-danger"
              @click="handleDeleteAgenda(form.id)"
            >
              Delete
            </button>
            <button
              v-else
              type="button"
              class="retro-btn"
              style="padding: 5px 10px; font-size: 0.78rem"
              @click="resetAgendaForm"
            >
              Clear Form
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
              @click="handleSaveAgenda"
            >
              Save Agenda
            </button>
          </div>
        </div>
      </div>
    </q-dialog>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useWorkspaceStore } from '../stores/useWorkspaceStore.js'
import { getAutoContrastText } from '../utils/palette.js'
import ColorSwatchesPicker from './ColorSwatchesPicker.vue'

const store = useWorkspaceStore()

// Default to November 2026 to match concept mockup & current metadata
const currentYear = ref(2026)
const currentMonth = ref(10) // 0-indexed: 10 = November
const highlightedDateStr = ref('2026-11-18')

const modalOpen = ref(false)
const selectedDateStr = ref('2026-11-18')

const form = ref({
  id: null,
  title: '',
  time: '10:00 AM',
  category: 'Meeting',
  color: '#1C477F',
  linked_book_id: 'book-alpha',
  notes: ''
})

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const monthYearLabel = computed(() => `${monthNames[currentMonth.value]} ${currentYear.value}`)

function changeMonth(delta) {
  let nextM = currentMonth.value + delta
  let nextY = currentYear.value
  if (nextM < 0) {
    nextM = 11
    nextY -= 1
  } else if (nextM > 11) {
    nextM = 0
    nextY += 1
  }
  currentMonth.value = nextM
  currentYear.value = nextY
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function formatYMD(y, m0, d) {
  return `${y}-${pad2(m0 + 1)}-${pad2(d)}`
}

const calendarCells = computed(() => {
  const y = currentYear.value
  const m = currentMonth.value
  const firstDayOfWeek = new Date(y, m, 1).getDay()
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  const prevMonthDays = new Date(y, m, 0).getDate()

  const cells = []

  // Leading days from previous month
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const d = prevMonthDays - i
    const prevM = m === 0 ? 11 : m - 1
    const prevY = m === 0 ? y - 1 : y
    const dateStr = formatYMD(prevY, prevM, d)
    cells.push({
      dateStr,
      dayNumber: d,
      isCurrentMonth: false,
      events: store.agendas.filter((a) => a.date === dateStr)
    })
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = formatYMD(y, m, d)
    cells.push({
      dateStr,
      dayNumber: d,
      isCurrentMonth: true,
      events: store.agendas.filter((a) => a.date === dateStr)
    })
  }

  // Trailing days to complete 35 or 42 grid cells
  const totalSlots = cells.length <= 35 ? 35 : 42
  const remaining = totalSlots - cells.length
  for (let d = 1; d <= remaining; d++) {
    const nextM = m === 11 ? 0 : m + 1
    const nextY = m === 11 ? y + 1 : y
    const dateStr = formatYMD(nextY, nextM, d)
    cells.push({
      dateStr,
      dayNumber: d,
      isCurrentMonth: false,
      events: store.agendas.filter((a) => a.date === dateStr)
    })
  }

  return cells
})

const eventsForSelectedDate = computed(() =>
  store.agendas.filter((a) => a.date === selectedDateStr.value)
)

const formattedSelectedDate = computed(() => {
  if (!selectedDateStr.value) return ''
  const [y, m, d] = selectedDateStr.value.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
})

function resetAgendaForm() {
  form.value = {
    id: null,
    title: '',
    time: '10:00 AM',
    category: 'Meeting',
    color: '#1C477F',
    linked_book_id: store.projectBooks[0]?.id || null,
    notes: ''
  }
}

function populateFormForEdit(ev) {
  form.value = {
    id: ev.id,
    title: ev.title,
    time: ev.time || '10:00 AM',
    category: ev.category || 'Meeting',
    color: ev.color || '#1C477F',
    linked_book_id: ev.linked_book_id || null,
    notes: ev.notes || ''
  }
}

function openDateModal(dateStr, eventToEdit = null) {
  selectedDateStr.value = dateStr
  highlightedDateStr.value = dateStr
  if (eventToEdit) {
    populateFormForEdit(eventToEdit)
  } else {
    resetAgendaForm()
  }
  modalOpen.value = true
}

async function handleSaveAgenda() {
  if (!form.value.title || !form.value.title.trim()) return
  await store.saveAgenda({
    ...form.value,
    date: selectedDateStr.value,
    title: form.value.title.trim()
  })
  resetAgendaForm()
}

async function handleDeleteAgenda(id) {
  if (!id) return
  await store.deleteAgenda(id)
  if (form.value.id === id) {
    resetAgendaForm()
  }
}
</script>

<style scoped>
.calendar-nav-bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cal-month-label {
  font-size: 0.98rem;
  font-weight: 700;
  color: #3B231C;
  min-width: 118px;
  text-align: center;
}

.cal-nav-arrow {
  background: transparent;
  border: 2px solid transparent;
  border-radius: 7px;
  font-size: 1.25rem;
  font-weight: 800;
  line-height: 1;
  color: #3B231C;
  cursor: pointer;
  padding: 2px 7px;
}

.cal-nav-arrow:hover {
  background-color: #DFD5BC;
  border-color: #3B231C;
}

.calendar-grid-wrapper {
  flex: 1;
  min-height: 0;
  border: 2.3px solid #3B231C;
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: #E9E2CE;
}

.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  background-color: #DFD5BC;
  border-bottom: 2px solid #3B231C;
}

.weekday-cell {
  text-align: center;
  padding: 8px 4px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #3B231C;
}

.calendar-days-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  grid-auto-rows: 1fr;
}

.calendar-day-cell {
  border-right: 1.5px solid #6A453B;
  border-bottom: 1.5px solid #6A453B;
  padding: 5px 4px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  cursor: pointer;
  background-color: #EFE9D8;
  transition: background-color 0.12s ease;
  overflow: hidden;
}

.calendar-day-cell:nth-child(7n) {
  border-right: none;
}

.calendar-day-cell:hover {
  background-color: #E3D9C1;
}

.calendar-day-cell.other-month {
  background-color: #E3DCCB;
  opacity: 0.55;
}

.day-number-row {
  display: flex;
  justify-content: center;
  margin-bottom: 1px;
}

.day-number-circle {
  font-size: 0.78rem;
  font-weight: 700;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #3B231C;
}

.day-number-circle.active {
  background-color: #1C477F;
  color: #F6F2E6;
  border: 1.5px solid #3B231C;
}

.day-events-stack {
  display: flex;
  flex-direction: column;
  gap: 3px;
  overflow-y: auto;
}

.event-pill-badge {
  font-size: 0.65rem;
  font-weight: 700;
  line-height: 1.15;
  padding: 3px 5px;
  border-radius: 5px;
  border: 1.5px solid #3B231C;
  box-shadow: 1px 1.5px 0 #6A453B;
  word-break: break-word;
  text-align: left;
}

.retro-modal-inner {
  border: 2px solid #3B231C;
  border-radius: 12px;
  background-color: #EFE9D8;
}

.existing-events-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.existing-event-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  background-color: #E5DEC9;
  border: 1.5px solid #6A453B;
  border-radius: 8px;
}

.event-color-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1.5px solid #3B231C;
  flex-shrink: 0;
}

.event-time-chip {
  font-size: 0.73rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 5px;
  border: 1.5px solid #3B231C;
  white-space: nowrap;
}

.event-row-title {
  font-size: 0.85rem;
  font-weight: 700;
  color: #3B231C;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-action-btn {
  background: transparent;
  border: none;
  color: #3B231C;
  cursor: pointer;
  padding: 3px;
  border-radius: 5px;
  display: inline-flex;
  align-items: center;
}

.icon-action-btn:hover {
  background-color: #CEAA7A;
}

.icon-action-btn.danger:hover {
  background-color: #8A3324;
  color: #F6F2E6;
}

.retro-divider {
  border: none;
  border-top: 1.5px solid rgba(106, 69, 59, 0.35);
}
</style>
