import { reactive } from 'vue'

export const STORAGE_KEYS = ['dayflow.activities', 'dayflow.categories', 'dayflow.dailyLogs']
export const storageStatus = reactive({ error: '' })
const blockedKeys = new Set()

function reportError(message) {
  storageStatus.error = message
}

export function readCollection(key, fallback = []) {
  let value
  try {
    const rawValue = localStorage.getItem(key)
    if (rawValue === null) return fallback
    value = JSON.parse(rawValue)
  } catch {
    blockedKeys.add(key)
    reportError('No se pudieron leer algunos datos guardados. Evita realizar cambios y recupera un respaldo.')
    return fallback
  }

  if (!Array.isArray(value)) {
    blockedKeys.add(key)
    reportError('No se pudieron leer algunos datos guardados. Evita realizar cambios y recupera un respaldo.')
    return fallback
  }
  return value
}

export function writeCollection(key, value) {
  if (blockedKeys.has(key)) {
    reportError('No se pudieron guardar los cambios. Revisa el espacio o los permisos del navegador y crea un respaldo si es posible.')
    throw new Error('La colección no se pudo leer')
  }

  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    reportError('No se pudieron guardar los cambios. Revisa el espacio o los permisos del navegador y crea un respaldo si es posible.')
    throw error
  }
}

export function exportBackup() {
  const collections = {}
  for (const key of STORAGE_KEYS) {
    const raw = localStorage.getItem(key)
    const value = raw === null ? [] : JSON.parse(raw)
    if (!Array.isArray(value)) throw new Error('Los datos almacenados tienen un formato inválido.')
    collections[key] = value
  }
  return { app: 'dayflow', version: 1, exportedAt: new Date().toISOString(), collections }
}

export function restoreBackup(backup) {
  const collections = backup?.collections
  const validObject = (item) => item && typeof item === 'object' && !Array.isArray(item)
  if (backup?.app !== 'dayflow' || backup.version !== 1 || !validObject(collections) ||
      !STORAGE_KEYS.every((key) => Array.isArray(collections[key]) && collections[key].every(validObject)) ||
      !collections['dayflow.activities'].every((item) => typeof item.id === 'string' && typeof item.title === 'string' && typeof item.date === 'string') ||
      !collections['dayflow.categories'].every((item) => typeof item.id === 'string' && typeof item.name === 'string') ||
      !collections['dayflow.dailyLogs'].every((item) => typeof item.date === 'string' && typeof item.content === 'string')) {
    throw new Error('El archivo no es un respaldo válido de DayFlow.')
  }
  const previous = Object.fromEntries(STORAGE_KEYS.map((key) => [key, localStorage.getItem(key)]))
  try {
    for (const key of STORAGE_KEYS) localStorage.setItem(key, JSON.stringify(collections[key]))
  } catch (error) {
    try {
      for (const key of STORAGE_KEYS) {
        if (previous[key] === null) localStorage.removeItem(key)
        else localStorage.setItem(key, previous[key])
      }
    } catch {
      reportError('No se pudo restaurar completamente el estado anterior. Conserva tu archivo de respaldo.')
    }
    throw new Error('No se pudo restaurar el respaldo. Revisa el espacio y los permisos del navegador.')
  }
}
