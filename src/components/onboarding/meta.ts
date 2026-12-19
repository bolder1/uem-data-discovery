// Lookups the onboarding screens share (kept apart from components for fast refresh).
import { Apple, CloudUpload, KeyRound, Mail, MapPin, Monitor, RefreshCw, Smartphone, TabletSmartphone, Terminal, Usb, type LucideIcon } from 'lucide-react'
import type { Platform } from '@/lib/gettingStarted'
import type { EnrollRequest, Priority } from '@/lib/onboarding'

export const PLATFORM_ICON: Record<Platform, LucideIcon> = {
  windows: Monitor,
  macos: Apple,
  ios: TabletSmartphone,
  android: Smartphone,
  linux: Terminal,
}

export const PRIORITY_ICON: Record<Priority, LucideIcon> = {
  usb: Usb, uploads: CloudUpload, email: Mail, passcode: KeyRound, updates: RefreshCw, lost: MapPin,
}

const STATUS = {
  pending: { dot: 'bg-warning-500', label: 'Waiting for approval' },
  approved: { dot: 'bg-success-500', label: 'Approved' },
  rejected: { dot: 'bg-gray-400', label: 'Rejected' },
} as const

export const requestStatus = (r: EnrollRequest) => STATUS[r.status]

