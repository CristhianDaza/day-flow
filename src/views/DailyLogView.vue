<script setup>
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import DailyLogEditor from '../components/daily-log/DailyLogEditor.vue'
import SummaryCard from '../components/dashboard/SummaryCard.vue'
import { useDailyLogStore } from '../stores/dailyLogStore'
import { exportBackup, restoreBackup } from '../services/storageService'
import { confirmDialog } from '../services/dialogService'
import { getTodayDate, formatDisplayDate } from '../utils/dates'

const dailyLogStore = useDailyLogStore()
const selectedDate = ref(getTodayDate())
const DRAFT_KEY = 'dayflow.dailyLogDrafts'
let drafts = {}
try {
  const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}')
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) drafts = saved
} catch {
  // The current note remains editable even if drafts cannot be read.
}
function draftFor(date) {
  return typeof drafts[date] === 'string' ? drafts[date] : dailyLogStore.getLogByDate(date)?.content || ''
}
const content = ref(draftFor(selectedDate.value))
const message = ref('')
const errorMessage = ref('')
const fileInput = ref(null)
const currentLog = computed(() => dailyLogStore.getLogByDate(selectedDate.value))
const isDirty = computed(() => content.value !== (currentLog.value?.content || ''))
const wordCount = computed(() => content.value.trim() ? content.value.trim().split(/\s+/).length : 0)
const selectedStatus = computed(() => isDirty.value ? 'Sin guardar' : currentLog.value?.content?.trim() ? 'Listo' : 'Vacío')

function persistDrafts() {
  try {
    if (Object.keys(drafts).length) localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts))
    else localStorage.removeItem(DRAFT_KEY)
    return true
  } catch {
    errorMessage.value = 'No se pudo guardar el borrador. Guarda el registro antes de salir.'
    return false
  }
}

function removeDraft(date) {
  delete drafts[date]
  return persistDrafts()
}

watch(content, (value) => {
  if (value === (dailyLogStore.getLogByDate(selectedDate.value)?.content || '')) {
    if (Object.hasOwn(drafts, selectedDate.value)) removeDraft(selectedDate.value)
  } else {
    drafts[selectedDate.value] = value
    persistDrafts()
  }
}, { flush: 'sync' })

async function confirmDiscard() {
  if (!isDirty.value) return true
  const confirmed = await confirmDialog({
    title: 'Cambios sin guardar',
    message: 'Tienes cambios sin guardar en esta nota. ¿Quieres descartarlos?',
    confirmLabel: 'Descartar cambios',
    danger: true,
  })
  return confirmed
}

async function changeDate(event) {
  const nextDate = event.target.value
  event.target.value = selectedDate.value
  if (!nextDate || nextDate === selectedDate.value || !(await confirmDiscard())) return
  removeDraft(selectedDate.value)
  selectedDate.value = nextDate
  content.value = draftFor(nextDate)
  event.target.value = nextDate
  message.value = ''
  errorMessage.value = ''
}

function saveLog() {
  try {
    dailyLogStore.saveLog(selectedDate.value, content.value)
    removeDraft(selectedDate.value)
    message.value = 'Registro guardado.'
    errorMessage.value = ''
  } catch {
    message.value = ''
    errorMessage.value = 'No se pudo guardar el registro. Tu texto sigue aquí para que puedas recuperarlo.'
  }
}

function downloadBackup() {
  try {
    const blob = new Blob([JSON.stringify(exportBackup(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `dayflow-respaldo-${getTodayDate()}.json`
    link.click()
    URL.revokeObjectURL(url)
    message.value = 'Respaldo descargado. Incluye los datos que ya guardaste.'
    errorMessage.value = ''
  } catch {
    errorMessage.value = 'No se pudo crear el respaldo. Comprueba que los datos del navegador sean accesibles y válidos.'
  }
}

async function importBackup(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (file.size > 10 * 1024 * 1024) {
    errorMessage.value = 'El archivo supera el límite de 10 MB.'
    return
  }
  try {
    const backup = JSON.parse(await file.text())
    if (!(await confirmDiscard())) return
    const confirmed = await confirmDialog({
      title: 'Restaurar respaldo',
      message: 'La restauración reemplazará todas tus actividades, categorías y registros guardados en este navegador.',
      confirmLabel: 'Restaurar respaldo',
      danger: true,
    })
    if (!confirmed) return
    restoreBackup(backup)
    removeDraft(selectedDate.value)
    window.location.reload()
  } catch (error) {
    errorMessage.value = error instanceof SyntaxError ? 'El archivo no contiene JSON válido.' : error.message
  }
}

onBeforeRouteLeave(async () => {
  const confirmed = await confirmDiscard()
  if (confirmed && isDirty.value) removeDraft(selectedDate.value)
  return confirmed
})
</script>

<template>
  <section class="page">
    <header class="page-header">
      <div>
        <p class="eyebrow">{{ formatDisplayDate(selectedDate) }}</p>
        <h1>Registro diario</h1>
        <p class="page-description">Guarda notas rápidas sobre lo que hiciste durante el día.</p>
      </div>
    </header>

    <div class="metric-grid">
      <SummaryCard label="Archivo" :value="dailyLogStore.logs.length" :detail="dailyLogStore.logs.length === 1 ? 'registro' : 'registros'" icon="log" />
      <SummaryCard label="Día seleccionado" :value="selectedStatus" detail="estado" tone="cyan" icon="calendar" />
      <SummaryCard label="Texto" :value="wordCount" :detail="wordCount === 1 ? 'palabra' : 'palabras'" tone="green" icon="filter" />
    </div>

    <div class="content-grid">
      <BaseCard class="stack">
        <div>
          <h2>Entrada del día</h2>
          <p class="muted">Un espacio breve para registrar lo importante.</p>
        </div>
        <label class="field" for="daily-date">
          <span>Fecha</span>
          <input id="daily-date" class="input" type="date" :value="selectedDate" required @input="changeDate" />
        </label>
        <DailyLogEditor v-model="content" @save="saveLog" />
        <p v-if="isDirty" class="muted" role="status">Tienes cambios sin guardar. El borrador se conserva en este navegador.</p>
        <p v-if="message" class="save-message" role="status">{{ message }}</p>
        <p v-if="errorMessage" class="storage-error" role="alert">{{ errorMessage }}</p>
      </BaseCard>

      <div class="stack">
        <BaseCard class="stack">
          <h2>Contexto</h2>
          <div class="insight-list">
            <article><span class="insight-dot" /><p>Fecha activa: {{ formatDisplayDate(selectedDate) }}</p></article>
            <article><span class="insight-dot insight-dot--cyan" /><p>{{ currentLog ? 'Ya existe una nota para este día.' : 'Todavía no hay nota guardada para este día.' }}</p></article>
            <article><span class="insight-dot insight-dot--green" /><p>Los datos se guardan en este navegador. Descarga un respaldo para conservarlos.</p></article>
          </div>
        </BaseCard>
        <BaseCard class="stack">
          <div>
            <h2>Respaldo de tus datos</h2>
            <p class="muted">Descarga actividades, categorías y registros guardados, o restaura una copia anterior.</p>
          </div>
          <div class="form-actions">
            <BaseButton variant="secondary" @click="downloadBackup">Descargar respaldo</BaseButton>
            <BaseButton variant="ghost" @click="fileInput?.click()">Restaurar respaldo</BaseButton>
          </div>
          <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="importBackup" />
        </BaseCard>
      </div>
    </div>
  </section>
</template>
