/**
 * Returns Tailwind badge class based on growth category
 */
export const getCategoryBadge = (category) => {
  switch (category) {
    case 'High':   return 'badge-high'
    case 'Medium': return 'badge-medium'
    case 'Low':    return 'badge-low'
    default:       return 'badge-medium'
  }
}

/**
 * Returns color hex for map markers / charts based on category or score
 */
export const getScoreColor = (score) => {
  if (score >= 70) return '#22c55e'   // green
  if (score >= 45) return '#f59e0b'   // amber
  return '#ef4444'                     // red
}

export const getCategoryColor = (category) => {
  switch (category) {
    case 'High':   return '#22c55e'
    case 'Medium': return '#f59e0b'
    case 'Low':    return '#ef4444'
    default:       return '#94a3b8'
  }
}

/**
 * Formats number with Indian locale (lakhs/crores)
 */
export const formatScore = (score) =>
  score != null ? score.toFixed(1) : '—'

/**
 * Returns gradient color string for heatmap intensity
 */
export const scoreToHeatIntensity = (score) => Math.min(1, score / 100)

/**
 * Truncates string to max length
 */
export const truncate = (str, max = 30) =>
  str?.length > max ? str.slice(0, max) + '…' : str
