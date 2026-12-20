import {
  Cloud,
  CloudCog,
  Boxes,
  Box,
  Container,
  HardDrive,
  Package,
  FolderTree,
  Database,
  Leaf,
  Snowflake,
  MessageSquare,
  FileText,
  SquareKanban,
  NotebookText,
  Laptop,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { providerById } from '@/data'
import type { ProviderCategory, ProviderId } from '@/types'

const ICONS: Record<string, LucideIcon> = {
  'aws-s3': Boxes,
  'azure-blob': Cloud,
  gcs: Container,
  'google-drive': HardDrive,
  dropbox: Package,
  box: Box,
  onedrive: CloudCog,
  sharepoint: FolderTree,
  postgres: Database,
  mysql: Database,
  mongodb: Leaf,
  snowflake: Snowflake,
  redshift: Database,
  bigquery: Database,
  slack: MessageSquare,
  confluence: FileText,
  jira: SquareKanban,
  salesforce: CloudCog,
  notion: NotebookText,
  endpoint: Laptop,
}

const TINT: Record<ProviderCategory, string> = {
  'Cloud Storage': 'bg-brand-50 text-brand-600 idp:bg-muted idp:text-foreground',
  Database: 'bg-violet-50 text-violet-600 idp:bg-muted idp:text-foreground',
  SaaS: 'bg-warning-50 text-warning-600 idp:bg-muted idp:text-foreground',
  Endpoint: 'bg-success-50 text-success-600 idp:bg-muted idp:text-foreground',
}

// Restore the category colour when the parent `group` is hovered/focused.
// Under IDP there are no category hues (brand + grey): the tile is neutral and hover turns it brand.
// ponytail: literal class strings (mirrors TINT) so Tailwind's scanner emits
// them — runtime-built `group-hover:${cls}` strings would be purged.
const TINT_HOVER: Record<ProviderCategory, string> = {
  'Cloud Storage':
    'group-hover:bg-brand-50 group-hover:text-brand-600 group-focus-visible:bg-brand-50 group-focus-visible:text-brand-600 idp:group-hover:bg-brand-50 idp:group-hover:text-brand idp:group-focus-visible:bg-brand-50 idp:group-focus-visible:text-brand',
  Database:
    'group-hover:bg-violet-50 group-hover:text-violet-600 group-focus-visible:bg-violet-50 group-focus-visible:text-violet-600 idp:group-hover:bg-brand-50 idp:group-hover:text-brand idp:group-focus-visible:bg-brand-50 idp:group-focus-visible:text-brand',
  SaaS: 'group-hover:bg-warning-50 group-hover:text-warning-600 group-focus-visible:bg-warning-50 group-focus-visible:text-warning-600 idp:group-hover:bg-brand-50 idp:group-hover:text-brand idp:group-focus-visible:bg-brand-50 idp:group-focus-visible:text-brand',
  Endpoint:
    'group-hover:bg-success-50 group-hover:text-success-600 group-focus-visible:bg-success-50 group-focus-visible:text-success-600 idp:group-hover:bg-brand-50 idp:group-hover:text-brand idp:group-focus-visible:bg-brand-50 idp:group-focus-visible:text-brand',
}

const SIZES = {
  sm: { box: 'size-8 rounded-md', icon: 'size-4' },
  md: { box: 'size-10 rounded-lg', icon: 'size-5' },
  lg: { box: 'size-12 rounded-xl', icon: 'size-6' },
}

export function ProviderIcon({
  providerId,
  size = 'md',
  className,
  bare = false,
  muted = false,
  liftOnHover = false,
}: {
  providerId: ProviderId
  size?: keyof typeof SIZES
  className?: string
  /** Render just the glyph (no tinted tile) — used inline, e.g. breadcrumbs. */
  bare?: boolean
  /** Grey the tile (neutral fill) for not-yet-active sources. */
  muted?: boolean
  /** When muted, restore the category colour on parent `group` hover/focus. */
  liftOnHover?: boolean
}) {
  const Icon = ICONS[providerId] ?? Database
  if (bare) return <Icon className={cn('size-4', className)} />
  const category = providerById(providerId)?.category
  const wrap = muted
    ? cn(
        'bg-secondary text-muted-foreground transition-colors',
        liftOnHover && category && TINT_HOVER[category],
      )
    : category
      ? TINT[category]
      : 'bg-secondary text-muted-foreground'
  const s = SIZES[size]
  return (
    <div
      className={cn(
        'flex items-center justify-center border border-black/5',
        wrap,
        s.box,
        className,
      )}
    >
      <Icon className={s.icon} />
    </div>
  )
}
