import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  GraduationCap,
  Globe,
  LifeBuoy,
  Library,
  NotebookPen,
  School,
  ShieldCheck,
  UtensilsCrossed,
  Users,
  type LucideIcon,
} from 'lucide-react'

/** Icons an admin can pick for a bookmark. Keys are stored in the config. */
export const BOOKMARK_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  calendar: { icon: CalendarDays, label: 'Timetable' },
  homework: { icon: NotebookPen, label: 'Homework' },
  library: { icon: Library, label: 'Library' },
  events: { icon: CalendarRange, label: 'Calendar' },
  lunch: { icon: UtensilsCrossed, label: 'Lunch' },
  help: { icon: LifeBuoy, label: 'Help' },
  learning: { icon: GraduationCap, label: 'Learning' },
  reading: { icon: BookOpen, label: 'Reading' },
  school: { icon: School, label: 'School' },
  people: { icon: Users, label: 'People' },
  safety: { icon: ShieldCheck, label: 'Safety' },
  web: { icon: Globe, label: 'Website' },
}

export function bookmarkIcon(key?: string): LucideIcon {
  return BOOKMARK_ICONS[key ?? '']?.icon ?? Globe
}
