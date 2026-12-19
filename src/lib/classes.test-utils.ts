// Test-only helpers: read a primitive's classes from server-rendered markup (vitest runs in node).
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

/** The class list of the first element carrying data-slot={slot}. */
export function classesOf(el: ReactElement, slot: string): string[] {
  const html = renderToStaticMarkup(el)
  const tag = html.match(new RegExp(`<[^>]*\\bdata-slot="${slot}"[^>]*>`))
  if (!tag) throw new Error(`no element with data-slot="${slot}"`)
  const cls = tag[0].match(/\bclass="([^"]*)"/)
  return cls ? cls[1].split(/\s+/).filter(Boolean) : []
}

/** The Current-look classes: everything without an idp: variant, space-joined. */
export const withoutIdp = (cls: string[]) => cls.filter((c) => !c.includes('idp:')).join(' ')

/** Only the classes that apply under the IDP look. */
export const idpOnly = (cls: string[]) => cls.filter((c) => c.includes('idp:'))
