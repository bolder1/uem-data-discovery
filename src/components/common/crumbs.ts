import type { Crumb } from './PageHeader'

/** IDP page head: the one crumb worth showing is the nearest parent you can go back to. */
export function backCrumb(crumbs?: Crumb[]): Crumb | undefined {
  return crumbs?.findLast((c) => c.to)
}
