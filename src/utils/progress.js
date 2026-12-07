import { formatDateInput } from './dates'
import { activityForDate, occursOnDate, sortActivitiesByTime } from './filters'

export function addDays(date, amount) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10)
}

export function getOverdueTasks(activities, now = new Date(), filters = {}) {
  const today = formatDateInput(now)
  const items = []
  for (const activity of activities) {
    if (activity.type !== 'task' || activity.date >= today) continue
    if (!activity.repeat || activity.repeat === 'none') {
      if (!activity.completed) items.push(activityForDate(activity, activity.date))
      continue
    }
    for (let offset = 30; offset >= 1; offset--) {
      const date = addDays(today, -offset)
      if (occursOnDate(activity, date)) {
        const occurrence = activityForDate(activity, date)
        if (!occurrence.completed) items.push(occurrence)
      }
    }
  }
  const query = (filters.query || '').trim().toLocaleLowerCase('es')
  return sortActivitiesByTime(items.filter((item) =>
    (!query || item.title.toLocaleLowerCase('es').includes(query)) &&
    (!filters.priority || item.priority === filters.priority) &&
    (!filters.category || item.category === filters.category),
  ))
}

export function getHabitDays(habit, endDate, count = 30) {
  return Array.from({ length: count }, (_, index) => {
    const date = addDays(endDate, index - count + 1)
    const scheduled = occursOnDate(habit, date)
    return { date, scheduled, completed: scheduled && activityForDate(habit, date).completed }
  })
}

export function getHabitStreak(habit, today) {
  if (habit.date > today) return 0
  let date = today
  let streak = 0
  let skippedToday = false
  while (date >= habit.date) {
    if (occursOnDate(habit, date)) {
      if (activityForDate(habit, date).completed) {
        streak++
      } else if (date === today && streak === 0 && !skippedToday) {
        skippedToday = true
      } else {
        break
      }
    }
    date = addDays(date, -1)
  }
  return streak
}
