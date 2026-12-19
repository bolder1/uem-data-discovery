import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsIdp } from '@/lib/look'

export interface Crumb {
  label: string
  to?: string
}

/** IDP page head: the one crumb worth showing is the nearest parent you can go back to. */
export function backCrumb(crumbs?: Crumb[]): Crumb | undefined {
  return crumbs?.findLast((c) => c.to)
}

/** IDP look: back arrow, 20/700 title, grey caption (spec 05 §6, IDP PageHead). */
function IdpPageHeader({ title, description, actions, breadcrumb, className }: Parameters<typeof PageHeader>[0]) {
  const back = backCrumb(breadcrumb)
  return (
    <div className={cn('space-y-2', className)}>
      {back?.to && (
        <Link data-slot="back-crumb" to={back.to}
          className="group -ml-1 inline-flex items-center gap-2 text-sm text-text-tertiary transition-colors hover:text-foreground">
          <span className="grid size-6 place-items-center rounded-md transition-colors group-hover:bg-muted">
            <ArrowLeft className="size-4" />
          </span>
          <span className="group-hover:underline">{back.label}</span>
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-foreground">{title}</h1>
          {description && <p className="max-w-[68ch] text-sm leading-relaxed text-text-tertiary">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  breadcrumb?: Crumb[]
  className?: string
}) {
  const idp = useIsIdp()
  if (idp) return <IdpPageHeader title={title} description={description} actions={actions} breadcrumb={breadcrumb} className={className} />
  return (
    <div className={cn('space-y-3', className)}>
      {breadcrumb && breadcrumb.length > 0 && (
        <nav className="flex items-center gap-1 text-sm text-muted-foreground">
          {breadcrumb.map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-3.5 opacity-60" />}
              {c.to ? (
                <Link
                  to={c.to}
                  className="transition-colors hover:text-foreground"
                >
                  {c.label}
                </Link>
              ) : (
                <span className="text-foreground">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {description && (
            <p className="max-w-2xl text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}
