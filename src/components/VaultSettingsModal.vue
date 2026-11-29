<template>
  <q-dialog :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
    <div class="retro-modal-card" style="max-width: 540px">
      <div class="row items-center justify-between q-mb-sm">
        <div>
          <h3 class="text-h6 text-weight-bolder q-my-none">
            Hybrid Local Storage &amp; Vault Settings
          </h3>
          <div class="text-caption text-weight-bold" style="color: #6A453B">
            100% Offline-First: SQLite3 (<code>app.db</code>) + Physical Markdown Vault (<code>.md</code>)
          </div>
        </div>
        <q-btn flat dense round icon="close" @click="$emit('update:modelValue', false)" />
      </div>

      <div class="retro-modal-inner q-pa-md q-mb-md">
        <!-- Current Active Vault Path -->
        <div class="q-mb-md">
          <label class="retro-field-label">Active Vault Folder Location (SQLite + .md Files)</label>
          <div class="row no-wrap q-gutter-xs">
            <input
              v-model="customPathInput"
              type="text"
              class="retro-input-box mono-text"
              style="font-size: 0.82rem"
              placeholder="/path/to/your/custom/vault"
            />
            <button
              type="button"
              class="retro-btn"
              title="Open Native OS Folder Picker"
              @click="handleNativeFolderBrowse"
            >
              Browse...
            </button>
          </div>
          <div class="text-caption q-mt-xs" style="color: #6A453B">
            Inside this folder: <code>app.db</code> (SQLite3) and <code>notes/&lt;project&gt;/*.md</code>
          </div>
        </div>

        <!-- Quick Location Presets (Support Both Default AppData & Custom Folder) -->
        <div class="row q-gutter-xs q-mb-md">
          <button
            type="button"
            class="retro-btn"
            style="font-size: 0.78rem; padding: 4px 10px"
            @click="handleResetWorkspaceVault"
          >
            Use Project Workspace Vault
          </button>
          <button
            type="button"
            class="retro-btn"
            style="font-size: 0.78rem; padding: 4px 10px"
            @click="handleUseOsAppData"
          >
            Use OS Default AppData Folder
          </button>
        </div>

        <!-- Storage Paths Summary -->
        <div class="vault-info-box mono-text q-mb-md">
          <div><strong>Platform:</strong> {{ store.storageInfo.platform }}</div>
          <div><strong>SQLite DB:</strong> {{ store.storageInfo.db_path }}</div>
          <div><strong>Bootstrap Config:</strong> {{ store.storageInfo.config_path }}</div>
          <div>
            <strong>Indexed Records:</strong>
            {{ store.stickyNotes.length }} Sticky Notes ·
            {{ store.agendas.length }} Agendas ·
            {{ store.projectBooks.length }} Project Books ·
            {{ store.notesIndex.length }} .md Files
          </div>
        </div>

        <!-- Auto-Start on Boot Toggle (Per TASK.md Section 3) -->
        <div class="row items-center justify-between">
          <div>
            <div class="text-weight-bolder" style="font-size: 0.88rem">
              Auto-Start on Boot (Linux / Windows / macOS)
            </div>
            <div class="text-caption" style="color: #6A453B">
              Automatically launch Desktop Management workspace when you sign in
            </div>
          </div>
          <input
            v-model="autoStartToggle"
            type="checkbox"
            style="width: 20px; height: 20px; accent-color: #1C477F; cursor: pointer"
          />
        </div>
      </div>

      <div class="row items-center justify-between">
        <span v-if="statusMessage" class="text-caption text-weight-bold" style="color: #1C477F">
          {{ statusMessage }}
        </span>
        <span v-else />
        <div class="row items-center q-gutter-sm">
          <button
            type="button"
            class="retro-btn"
            @click="$emit('update:modelValue', false)"
          >
            Close
          </button>
          <button
            type="button"
            class="retro-btn retro-btn-navy"
            @click="handleSaveSettings"
          >
            Apply Vault Settings
          </button>
        </div>
      </div>
    </div>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useWorkspaceStore } from '../stores/useWorkspaceStore.js'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

defineEmits(['update:modelValue'])

const store = useWorkspaceStore()
const customPathInput = ref('')
const autoStartToggle = ref(false)
const statusMessage = ref('')

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      customPathInput.value = store.storageInfo.storage_root || ''
      autoStartToggle.value = Boolean(store.storageInfo.auto_start)
      statusMessage.value = ''
    }
  },
  { immediate: true }
)

async function handleNativeFolderBrowse() {
  const picked = await store.pickNativeVaultFolder()
  if (picked) {
    customPathInput.value = picked
  }
}

async function handleResetWorkspaceVault() {
  await store.updateVaultSettings({
    reset_default: true,
    auto_start: autoStartToggle.value
  })
  customPathInput.value = store.storageInfo.storage_root
  statusMessage.value = 'Switched to Project Workspace Vault!'
}

async function handleUseOsAppData() {
  await store.updateVaultSettings({
    use_os_appdata: true,
    auto_start: autoStartToggle.value
  })
  customPathInput.value = store.storageInfo.storage_root
  statusMessage.value = 'Switched to OS AppData Vault!'
}

async function handleSaveSettings() {
  await store.updateVaultSettings({
    storage_root: customPathInput.value.trim(),
    auto_start: autoStartToggle.value,
    copy_existing: true
  })
  customPathInput.value = store.storageInfo.storage_root
  statusMessage.value = 'Vault path & SQLite3 storage updated!'
}
</script>

<style scoped>
.retro-modal-inner {
  border: 2px solid #3B231C;
  border-radius: 12px;
  background-color: #EFE9D8;
}

.vault-info-box {
  background-color: #E3D9C1;
  border: 1.5px solid #6A453B;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 0.75rem;
  line-height: 1.55;
  color: #2B1810;
  word-break: break-all;
}
</style>
