<template>
  <div class="color-picker-block">
    <div class="row items-center justify-between q-mb-xs">
      <span class="retro-field-label q-mb-none">{{ label }}</span>
      <button
        type="button"
        class="retro-btn q-py-xs q-px-sm"
        style="font-size: 0.76rem; padding: 3px 10px"
      >
        + Custom HEX
        <q-popup-proxy cover transition-show="scale" transition-hide="scale">
          <div class="retro-color-popup q-pa-sm">
            <div class="text-weight-bold q-mb-xs" style="font-size: 0.8rem">
              Custom HEX Color Picker
            </div>
            <q-color
              :model-value="modelValue"
              format-model="hex"
              no-header-tabs
              default-view="spectrum"
              @update:model-value="onSelectColor"
            />
            <div class="row items-center justify-between q-mt-xs">
              <input
                type="text"
                class="retro-input-box"
                style="padding: 4px 8px; font-size: 0.8rem; width: 110px"
                :value="modelValue"
                @change="onManualHex($event.target.value)"
              />
              <q-btn v-close-popup flat dense label="Done" size="sm" class="text-weight-bold" />
            </div>
          </div>
        </q-popup-proxy>
      </button>
    </div>

    <div class="row items-center q-gutter-sm">
      <!-- 5 Default Swatches from Coolors Palette 144 -->
      <button
        v-for="swatch in PALETTE_144"
        :key="swatch.hex"
        type="button"
        class="swatch-circle"
        :class="{ active: isSameColor(modelValue, swatch.hex) }"
        :style="{ backgroundColor: swatch.hex }"
        :title="`${swatch.name} (${swatch.hex})`"
        @click="onSelectColor(swatch.hex)"
      >
        <span
          v-if="isSameColor(modelValue, swatch.hex)"
          class="swatch-ring"
        />
      </button>

      <!-- If user picked a custom color outside Palette 144, show custom active swatch -->
      <button
        v-if="!isPresetColor(modelValue)"
        type="button"
        class="swatch-circle active"
        :style="{ backgroundColor: modelValue }"
        :title="`Custom (${modelValue})`"
      >
        <span class="swatch-ring" />
      </button>

      <!-- Live Auto-Contrast Preview Badge -->
      <div
        class="auto-contrast-badge q-ml-auto"
        :style="{
          backgroundColor: modelValue,
          color: getAutoContrastText(modelValue)
        }"
      >
        <span>Auto-contrast</span>
        <span class="mono-text" style="font-size: 0.68rem; opacity: 0.9">{{ modelValue }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { PALETTE_144, normalizeHex, getAutoContrastText } from '../utils/palette.js'

const props = defineProps({
  modelValue: {
    type: String,
    default: '#1C477F'
  },
  label: {
    type: String,
    default: 'Preset Color Swatches'
  }
})

const emit = defineEmits(['update:modelValue'])

function isSameColor(a, b) {
  return normalizeHex(a) === normalizeHex(b)
}

function isPresetColor(hex) {
  const norm = normalizeHex(hex)
  return PALETTE_144.some((p) => p.hex === norm)
}

function onSelectColor(val) {
  if (!val) return
  emit('update:modelValue', normalizeHex(val, props.modelValue))
}

function onManualHex(val) {
  emit('update:modelValue', normalizeHex(val, props.modelValue))
}
</script>

<style scoped>
.swatch-circle {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2.5px solid #3B231C;
  cursor: pointer;
  position: relative;
  padding: 0;
  transition: transform 0.12s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.swatch-circle:hover {
  transform: scale(1.1);
}

.swatch-circle.active {
  box-shadow: 0 0 0 2px #F2ECE0, 0 0 0 4.5px #3B231C;
}

.auto-contrast-badge {
  border: 2px solid #3B231C;
  border-radius: 8px;
  padding: 3px 9px;
  font-size: 0.72rem;
  font-weight: 700;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.15;
  box-shadow: 2px 2px 0 #6A453B;
}

.retro-color-popup {
  background-color: #F2ECE0;
  border: 2.5px solid #3B231C;
  border-radius: 12px;
  color: #3B231C;
}
</style>
