function dateNumber(value) {
  const [year, month, day] = value.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / 86400000
}

export function occursOnDate(activity, date) {
  if (!date || date < activity.date) return false
  const days = dateNumber(date) - dateNumber(activity.date)
  if (!Number.isFinite(days)) return false
  switch (activity.repeat) {
    case 'daily': return true
    case 'weekly': return days % 7 === 0
    case 'monthly': return date.slice(8, 10) === activity.date.slice(8, 10)
    case 'custom': return days % (Math.max(1, Number(activity.repeatInterval) || 1)) === 0
    default: return days === 0
  }
}

export function activityForDate(activity, date) {
  const occurrenceDate = date || activity.date
  const recurring = activity.repeat && activity.repeat !== 'none'
  const state = recurring ? activity.occurrences?.[occurrenceDate] : activity
  const routineItems = (activity.routineItems || []).map((item) => ({
    ...item,
    completed: recurring ? Boolean(state?.items?.[item.id]) : Boolean(item.completed),
  }))
  const completed = activity.type === 'routine' && routineItems.length
    ? routineItems.every((item) => item.completed)
    : Boolean(state?.completed)
  return { ...activity, occurrenceDate, completed, routineItems }
}

export function filterActivities(activities, filters = {}) {
  return activities
    .filter((activity) => !filters.date || occursOnDate(activity, filters.date))
    .map((activity) => activityForDate(activity, filters.date || activity.date))
    .filter((activity) => {
      const matchesCategory = !filters.category || activity.category === filters.category
      const matchesType = !filters.type || activity.type === filters.type
      const matchesStatus = !filters.status ||
        (filters.status === 'completed' && activity.completed) ||
        (filters.status === 'pending' && !activity.completed)
      const matchesPriority = !filters.priority || activity.priority === filters.priority
      const query = (filters.query || '').trim().toLocaleLowerCase('es')
      const matchesQuery = !query || activity.title.toLocaleLowerCase('es').includes(query)
      return matchesCategory && matchesType && matchesStatus && matchesPriority && matchesQuery
    })
}

export function sortActivitiesByTime(activities) {
  return [...activities].sort((a, b) => {
    const dateA = `${a.occurrenceDate || a.date || '9999-12-31'}T${a.time || '23:59'}`
    const dateB = `${b.occurrenceDate || b.date || '9999-12-31'}T${b.time || '23:59'}`
    return dateA.localeCompare(dateB)
  })
}
