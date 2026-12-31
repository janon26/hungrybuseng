import React, { useEffect, useState } from 'react'
import { openStatus } from '../utils/hours'

/** "Open until 10PM" or "Closed · opens 5PM". Renders nothing when the hours are unknown. */
export const OpenBadge: React.FC<{ hours?: string; onPaper?: boolean }> = ({ hours, onPaper }) => {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const timer = window.setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  const status = hours ? openStatus(hours, now) : null
  if (!status) return null

  const tone = onPaper
    ? status.open
      ? 'bg-emerald-100 text-emerald-800'
      : 'bg-red-100 text-red-800'
    : status.open
      ? 'bg-emerald-500/15 text-emerald-300'
      : 'bg-red-500/15 text-red-300'
  return <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${tone}`}>{status.label}</span>
}
