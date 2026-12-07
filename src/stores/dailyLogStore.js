import { ref } from 'vue'
import { defineStore } from 'pinia'
import { dailyLogService } from '../services/dailyLogService'
import { createId } from '../utils/ids'
import { getNowIso } from '../utils/dates'

export const useDailyLogStore = defineStore('dailyLogs', () => {
  const logs = ref(dailyLogService.list())

  function getLogByDate(date) {
    return logs.value.find((log) => log.date === date) || null
  }

  function saveLog(date, content) {
    const existing = getLogByDate(date)
    const now = getNowIso()
    const nextLogs = existing
      ? logs.value.map((log) => log.date === date ? { ...log, content, updatedAt: now } : log)
      : [...logs.value, { id: createId('log'), date, content, createdAt: now, updatedAt: now }]
    dailyLogService.save(nextLogs)
    logs.value = nextLogs
  }

  return { logs, getLogByDate, saveLog }
})
