import type { AppStatus, ConnectionStatus, ScanStatus } from '@/types'

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(value >= 100 || i === 0 ? 0 : 1)} ${units[i]}`
}

const dateTimeFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const dateFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export function formatDateTime(iso?: string): string {
  if (!iso) return '—'
  return dateTimeFmt.format(new Date(iso))
}

export function formatDate(iso?: string): string {
  if (!iso) return '—'
  return dateFmt.format(new Date(iso))
}

/** Date-only values (seed data) show as a date; full timestamps also show the time. */
export function formatWhen(at: string): string {
  return at.includes('T') ? formatDateTime(at) : formatDate(at)
}

export function formatDuration(sec?: number): string {
  if (sec == null) return '—'
  if (sec < 60) return `${sec}s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m}m ${s}s` : `${m}m`
}

type Meta = { label: string; dot: string; badge: string }

export const STATUS_META: Record<ConnectionStatus, Meta> = {
  connected: {
    label: 'Connected',
    dot: 'bg-success-500',
    badge: 'bg-success-50 text-success-700 border-success-200',
  },
  error: {
    label: 'Error',
    dot: 'bg-danger-500',
    badge: 'bg-danger-50 text-danger-700 border-danger-200',
  },
  'not-configured': {
    label: 'Not configured',
    dot: 'bg-gray-300',
    badge: 'bg-gray-100 text-gray-600 border-gray-200',
  },
  scanning: {
    label: 'Scanning',
    dot: 'bg-warning-500 animate-pulse',
    badge: 'bg-warning-50 text-warning-700 border-warning-200',
  },
}

export const SCAN_STATUS_META: Record<ScanStatus, Meta> = {
  completed: {
    label: 'Completed',
    dot: 'bg-success-500',
    badge: 'bg-success-50 text-success-700 border-success-200',
  },
  running: {
    label: 'Running',
    dot: 'bg-warning-500 animate-pulse',
    badge: 'bg-warning-50 text-warning-700 border-warning-200',
  },
  failed: {
    label: 'Failed',
    dot: 'bg-danger-500',
    badge: 'bg-danger-50 text-danger-700 border-danger-200',
  },
  queued: {
    label: 'Queued',
    dot: 'bg-gray-300',
    badge: 'bg-gray-100 text-gray-600 border-gray-200',
  },
}

export const APP_STATUS_META: Record<AppStatus, Meta> = {
  published: {
    label: 'Published',
    dot: 'bg-success-500',
    badge: 'bg-success-50 text-success-700 border-success-200',
  },
  draft: {
    label: 'Draft',
    dot: 'bg-gray-300',
    badge: 'bg-gray-100 text-gray-600 border-gray-200',
  },
  publishing: {
    label: 'Publishing',
    dot: 'bg-warning-500 animate-pulse',
    badge: 'bg-warning-50 text-warning-700 border-warning-200',
  },
}
