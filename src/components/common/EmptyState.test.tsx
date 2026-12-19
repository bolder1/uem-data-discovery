import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ShieldCheck } from 'lucide-react'
import { EmptyState } from './EmptyState'
import { rootClasses, withoutIdp } from '@/lib/classes.test-utils'

const el = <EmptyState icon={ShieldCheck} title="No policies yet" description="Create one." action={<button>Create</button>} />
const iconTile = (h: string) => h.match(/<div class="([^"]*size-12[^"]*)"/)?.[1].split(/\s+/) ?? []

describe('EmptyState — Current look is pinned', () => {
  it('root', () => expect(withoutIdp(rootClasses(el))).toMatchSnapshot())
  it('icon tile', () => expect(withoutIdp(iconTile(renderToStaticMarkup(el)))).toMatchSnapshot())
})
