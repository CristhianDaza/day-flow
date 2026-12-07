import { activityForDate, occursOnDate, sortActivitiesByTime } from './filters'
import { formatDateInput } from './dates'

function addDays(date, days) {
  const [year, month, day] = date.split('-').map(Number)
  const result = new Date(Date.UTC(year, month - 1, day + days))
  return result.toISOString().slice(0, 10)
}

export function getUpcomingReminders(activities, now = new Date(), limit = 4) {
  const today = formatDateInput(now)
  const reminders = []
  for (const activity of activities) {
    if (activity.type !== 'reminder') continue
    let date = activity.date > today ? activity.date : today
    for (let day = 0; day <= 3700; day++, date = addDays(date, 1)) {
      if (activity.repeat === 'none' && date > activity.date) break
      if (!occursOnDate(activity, date)) continue
      const occurrence = activityForDate(activity, date)
      if (occurrence.completed) continue
      const deadline = new Date(`${date}T${activity.time || '23:59:59'}`)
      if (deadline < now) continue
      reminders.push(occurrence)
      break
    }
  }
  return sortActivitiesByTime(reminders).slice(0, limit)
}

export function getDueReminders(activities, now = new Date(), windowMs = 90000) {
  const date = formatDateInput(now)
  return activities.filter((activity) => {
    if (activity.type !== 'reminder' || !activity.time || !occursOnDate(activity, date)) return false
    if (activityForDate(activity, date).completed) return false
    const due = new Date(`${date}T${activity.time}`).getTime()
    return now.getTime() >= due && now.getTime() - due < windowMs
  }).map((activity) => activityForDate(activity, date))
}
