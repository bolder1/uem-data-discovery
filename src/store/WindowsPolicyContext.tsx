// In-session store for Windows Management Policies. Every change stamps the
// policy's audit with the current user, so the detail page can show it.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { CategoryId, CategorySettings, WindowsPolicy } from '@/data/windowsPolicySchema'
import { seedWindowsPolicies } from '@/data/windowsPolicies'
import { copyName, movePolicy } from '@/lib/windowsPolicy'

const CURRENT_USER = 'gautam'
const uid = () => `wp-${Math.random().toString(36).slice(2, 9)}`
const stamp = () => ({ at: new Date().toISOString(), by: CURRENT_USER })

type Editable = Partial<Pick<WindowsPolicy, 'name' | 'description' | 'enabled' | 'groupIds'>>

interface WindowsPolicyStore {
  /** Sorted by priority, highest first. */
  policies: WindowsPolicy[]
  addPolicy: (p: Omit<WindowsPolicy, 'id' | 'audit'>) => WindowsPolicy
  /** `null` removes the category from the policy. */
  updateCategory: (id: string, cat: CategoryId, values: CategorySettings | null) => void
  updatePolicy: (id: string, patch: Editable) => void
  move: (id: string, dir: 'up' | 'down') => void
  duplicate: (id: string) => WindowsPolicy
  remove: (id: string) => void
}

const Ctx = createContext<WindowsPolicyStore | null>(null)

const renumber = (list: WindowsPolicy[]) =>
  [...list].sort((a, b) => a.order - b.order).map((p, i) => ({ ...p, order: i + 1 }))

export function WindowsPolicyProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<WindowsPolicy[]>(seedWindowsPolicies)

  const patch = useCallback((id: string, fn: (p: WindowsPolicy) => WindowsPolicy) => {
    setList((all) => all.map((p) => (p.id === id ? { ...fn(p), audit: stamp() } : p)))
  }, [])

  const addPolicy = useCallback((p: Omit<WindowsPolicy, 'id' | 'audit'>) => {
    const created: WindowsPolicy = { ...p, id: uid(), audit: stamp() }
    setList((all) => renumber([...all, created]))
    return created
  }, [])

  const updateCategory = useCallback(
    (id: string, cat: CategoryId, values: CategorySettings | null) =>
      patch(id, (p) => {
        const categories = { ...p.categories }
        if (values === null) delete categories[cat]
        else categories[cat] = values
        return { ...p, categories }
      }),
    [patch],
  )

  const updatePolicy = useCallback((id: string, edit: Editable) => patch(id, (p) => ({ ...p, ...edit })), [patch])

  const move = useCallback((id: string, dir: 'up' | 'down') => setList((all) => movePolicy(all, id, dir)), [])

  const duplicate = useCallback(
    (id: string) => {
      const src = list.find((p) => p.id === id)
      if (!src) throw new Error(`Unknown policy ${id}`)
      const copy: WindowsPolicy = {
        ...src,
        id: uid(),
        name: copyName(src.name, list),
        order: list.length + 1,
        enabled: false,
        audit: stamp(),
      }
      setList((all) => renumber([...all, copy]))
      return copy
    },
    [list],
  )

  const remove = useCallback((id: string) => setList((all) => renumber(all.filter((p) => p.id !== id))), [])

  const value = useMemo<WindowsPolicyStore>(
    () => ({
      policies: [...list].sort((a, b) => a.order - b.order),
      addPolicy,
      updateCategory,
      updatePolicy,
      move,
      duplicate,
      remove,
    }),
    [list, addPolicy, updateCategory, updatePolicy, move, duplicate, remove],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWindowsPolicies() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useWindowsPolicies must be used inside WindowsPolicyProvider')
  return ctx
}
