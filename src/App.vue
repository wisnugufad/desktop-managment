<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <q-page class="spatial-workspace">
        <!-- When a Project Book is clicked on the Bookshelf, show its Markdown Notes Workspace -->
        <ProjectNotesDialog v-if="store.activeBook" />

        <!-- Default 3-Panel Spatial Room Workspace (Left Column: Clock Card + Room Wall | Center: Calendar | Right: Bookshelf) -->
        <div v-else class="spatial-grid">
          <div class="left-spatial-column">
            <DigitalClockCard @open-settings="settingsModalOpen = true" />
            <WallBoardPanel class="col-grow" />
          </div>
          <AgendaCalendarPanel />
          <ProjectBookshelfPanel />
        </div>

        <!-- Hybrid Local Storage (SQLite3 + Markdown Vault) Settings Dialog -->
        <VaultSettingsModal v-model="settingsModalOpen" />
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useWorkspaceStore } from './stores/useWorkspaceStore.js'
import DigitalClockCard from './components/DigitalClockCard.vue'
import WallBoardPanel from './components/WallBoardPanel.vue'
import AgendaCalendarPanel from './components/AgendaCalendarPanel.vue'
import ProjectBookshelfPanel from './components/ProjectBookshelfPanel.vue'
import ProjectNotesDialog from './components/ProjectNotesDialog.vue'
import VaultSettingsModal from './components/VaultSettingsModal.vue'

const store = useWorkspaceStore()
const settingsModalOpen = ref(false)

onMounted(() => {
  store.fetchWorkspaceState()
})
</script>
