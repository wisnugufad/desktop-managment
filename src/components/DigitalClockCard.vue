<template>
  <section class="retro-panel-card digital-clock-card">
    <div class="clock-inner-display">
      <!-- Left: App Logo Badge + Digital Time HH:MM:SS -->
      <div class="row items-center no-wrap q-gutter-sm">
        <img
          :src="appLogoUrl"
          alt="App Logo"
          class="clock-app-logo"
          title="Desktop Management Workspace"
        />
        <div class="clock-time-block">
          <span class="clock-digits mono-text">{{ clockTime }}</span>
        </div>
      </div>

      <!-- Right: Day, Date & Gear-Cog Vault Settings Button -->
      <div class="row items-center no-wrap q-gutter-sm">
        <div class="clock-meta-block">
          <div class="clock-day-badge">{{ clockDayName }}</div>
          <div class="clock-full-date">{{ clockFullDate }}</div>
        </div>

        <button
          type="button"
          class="clock-settings-cog-btn"
          title="Vault & SQLite3 Storage Settings"
          @click="$emit('open-settings')"
        >
          <q-icon name="settings" size="20px" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import appLogoUrl from '../../assets/icon.png'

defineEmits(['open-settings'])

const clockTime = ref('00:00:00')
const clockDayName = ref('')
const clockFullDate = ref('')
let timer = null

function updateClock() {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  clockTime.value = `${hh}:${mm}:${ss}`

  clockDayName.value = now.toLocaleDateString('en-US', {
    weekday: 'long'
  })
  clockFullDate.value = now.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

onMounted(() => {
  updateClock()
  timer = setInterval(updateClock, 1000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.digital-clock-card {
  flex: 0 0 auto;
  height: auto;
  min-height: 0 !important;
  padding: 12px 16px;
}

.clock-inner-display {
  background-color: #1C477F;
  border: 2.3px solid #3B231C;
  border-radius: 12px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.15), -4px 4px 0 #6A453B;
}

.clock-time-block {
  display: flex;
  align-items: baseline;
}

.clock-app-logo {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 2px solid #3B231C;
  box-shadow: 0 2px 0 #6A453B;
  object-fit: cover;
  background-color: #F6F2E6;
  flex-shrink: 0;
}

.clock-digits {
  font-size: 1.9rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: #F6F2E6;
  line-height: 1;
  text-shadow: 2px 2px 0 #3B231C;
}

.clock-meta-block {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 3px;
}

.clock-day-badge {
  background-color: #CEAA7A;
  color: #2B1810;
  border: 1.5px solid #3B231C;
  border-radius: 6px;
  padding: 1px 8px;
  font-size: 0.7rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.clock-full-date {
  font-size: 0.78rem;
  font-weight: 700;
  color: #E9E2CE;
}

.clock-settings-cog-btn {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  border: 2px solid #3B231C;
  background-color: #E9E2CE;
  color: #3B231C;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 0 #6A453B;
  transition: transform 0.15s ease, background-color 0.15s ease;
  flex-shrink: 0;
}

.clock-settings-cog-btn:hover {
  background-color: #CEAA7A;
  transform: rotate(30deg);
}

.clock-settings-cog-btn:active {
  transform: translateY(1px) rotate(30deg);
}
</style>
