// Test-only helpers: read a primitive's classes from server-rendered markup (vitest runs in node).
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

/** The class list of the first element carrying data-slot={slot}. */
export function classesOf(el: ReactElement, slot: string): string[] {
  const html = renderToStaticMarkup(el)
  const tag = html.match(new RegExp(`<[^>]*\\bdata-slot="${slot}"[^>]*>`))
  if (!tag) throw new Error(`no element with data-slot="${slot}"`)
  return splitClass(tag[0])
}

/** The class list of the outermost element (a component with no data-slot of its own). */
export const rootClasses = (el: ReactElement): string[] =>
  splitClass(renderToStaticMarkup(el).match(/^<[^>]*>/)?.[0] ?? '')

const ENTITIES: Record<string, string> = { '&amp;': '&', '&gt;': '>', '&lt;': '<', '&quot;': '"', '&#x27;': "'" }
function splitClass(tag: string): string[] {
  const cls = tag.match(/\bclass="([^"]*)"/)?.[1] ?? ''
  return cls.replace(/&(amp|gt|lt|quot|#x27);/g, (e) => ENTITIES[e]).split(/\s+/).filter(Boolean)
}

/** The Current-look classes: everything without an idp: variant, space-joined. */
export const withoutIdp = (cls: string[]) => cls.filter((c) => !c.includes('idp:')).join(' ')

/** Only the classes that apply under the IDP look. */
export const idpOnly = (cls: string[]) => cls.filter((c) => c.includes('idp:'))

/** Markup as the Current look sees it: every idp: class removed. */
export const currentMarkup = (html: string) => html.replace(/ ?idp:[^\s"]+/g, '').replace(/class=" /g, 'class="')
