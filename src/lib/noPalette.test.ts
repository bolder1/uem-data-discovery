/// <reference types="node" />
// Guard for the IDP look: colours go through semantic tokens (success, warning, danger,
// gray, brand, severity-high; gray is re-pointed in index.css), never raw Tailwind palette classes, so the Look switch
// reaches them. Decorative tile hues (violet, teal, cyan, fuchsia, rose, orange-50/600)
// are allowed: index.css neutralises them under the IDP look.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('..', import.meta.url))

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return sources(p)
    return /\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name) ? [p] : []
  })
}

// Read every file once: the three checks share it (re-reading per check timed out on a busy machine).
let files: [string, string][] | undefined
const contents = () => (files ??= sources(SRC).map((f) => [f, readFileSync(f, 'utf8')]))

function offenders(pattern: RegExp): string[] {
  return contents().flatMap(([file, text]) =>
    [...text.matchAll(pattern)].map((m) => `${file.slice(SRC.length)}: ${m[0]}`),
  )
}

const PALETTE = /\b[a-z]+(?:-[a-z]+)*-(?:emerald|amber|red|slate|blue|green|yellow|zinc|neutral|stone|lime|sky|indigo|purple|pink)-\d{2,3}\b/g

describe('no raw palette classes', { timeout: 30_000 }, () => {
  it('uses semantic colour tokens instead of Tailwind palette families', () => {
    expect(offenders(PALETTE)).toEqual([])
  })

  it('uses severity-high instead of orange-500', () => {
    expect(offenders(/\b[a-z]+-orange-500\b/g)).toEqual([])
  })

  it('uses text-2xs / text-3xs instead of fixed 11px / 10px text', () => {
    expect(offenders(/\btext-\[1[01]px\]/g)).toEqual([])
  })
})
