// The portal store the ported admin pages expect (same API as the portal app's useStore),
// over the pure functions in state.ts. Saved under uem.portal and kept in step across tabs.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppRequest, FormField, ManagedDevice, PortalConfig, PublishedVersion } from './types'
import { useSetting } from '@/proposed/settings/settingsContext'
import * as P from './state'

interface Store extends Omit<P.PortalState, 'syncs'> {
  devices: ManagedDevice[]
  latest: PublishedVersion
  hasUnpublished: boolean
  updateDraft: (fn: (d: PortalConfig) => PortalConfig) => void
  discardDraft: () => void
  publish: (note: string, who: string) => void
  syncDevice: (deviceId: string) => void
  configFor: (deviceId: string) => PortalConfig
  submitRequest: (r: { appName: string; inCatalog: boolean; answers: AppRequest['answers']; fields: FormField[]; deviceId: string }) => string
  decideRequest: (id: string, status: 'approved' | 'denied', note: string, who: string, opts?: { addToCatalog?: boolean }) => void
  withdrawRequest: (id: string, who: string) => void
  resetDemo: () => void
}

const Ctx = createContext<Store | null>(null)

function read(): P.PortalState {
  try {
    return P.loadPortal(localStorage.getItem(P.PORTAL_KEY))
  } catch {
    return P.seedPortal()
  }
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<P.PortalState>(read)
  // Settings › Self-service portal › Approval required.
  const approvalRequired = useSetting<boolean>('approvalRequired')

  useEffect(() => {
    try {
      localStorage.setItem(P.PORTAL_KEY, P.serializePortal(state))
    } catch {
      /* storage blocked: lasts until reload */
    }
  }, [state])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === P.PORTAL_KEY) setState(P.loadPortal(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const devices = useMemo(() => P.portalDevices(state), [state])
  const latest = P.latestVersion(state)
  const hasUnpublished = JSON.stringify(state.draft) !== JSON.stringify(latest.config)

  const updateDraft = useCallback((fn: (d: PortalConfig) => PortalConfig) => setState((s) => ({ ...s, draft: fn(structuredClone(s.draft)) })), [])
  const discardDraft = useCallback(() => setState((s) => ({ ...s, draft: structuredClone(P.latestVersion(s).config) })), [])
  const publish = useCallback((note: string, who: string) => setState((s) => P.publish(s, note, who)), [])
  const syncDevice = useCallback((id: string) => setState((s) => P.syncDevice(s, id)), [])
  const configFor = useCallback(
    (deviceId: string) => {
      const d = devices.find((x) => x.id === deviceId)
      return (state.versions.find((v) => v.version === d?.syncedVersion) ?? latest).config
    },
    [devices, state.versions, latest],
  )
  const submitRequest: Store['submitRequest'] = useCallback((r) => {
    const id = `r-${1043 + Math.floor(Math.random() * 900)}`
    setState((s) => P.submitRequest(s, id, r, { autoApprove: !approvalRequired }))
    return id
  }, [approvalRequired])
  const decideRequest: Store['decideRequest'] = useCallback((id, status, note, who, opts) => setState((s) => P.decideRequest(s, id, status, note, who, opts)), [])
  const withdrawRequest = useCallback((id: string, who: string) => setState((s) => P.withdrawRequest(s, id, who)), [])
  const resetDemo = useCallback(() => setState(P.seedPortal()), [])

  const value = useMemo<Store>(
    () => ({
      draft: state.draft,
      versions: state.versions,
      requests: state.requests,
      audit: state.audit,
      devices,
      latest,
      hasUnpublished,
      updateDraft,
      discardDraft,
      publish,
      syncDevice,
      configFor,
      submitRequest,
      decideRequest,
      withdrawRequest,
      resetDemo,
    }),
    [state, devices, latest, hasUnpublished, updateDraft, discardDraft, publish, syncDevice, configFor, submitRequest, decideRequest, withdrawRequest, resetDemo],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside PortalProvider')
  return s
}
export const usePortal = useStore

export const SECTION_META = {
  catalog: { label: 'App Catalog', description: 'Browse and install apps the school has approved.' },
  requests: { label: 'App Requests', description: 'Ask the school admin for an app that isn’t in the catalog.' },
  bookmarks: { label: 'Bookmarks', description: 'Links to school sites and resources.' },
  notifications: { label: 'Notifications', description: 'Announcements and alerts from the school and IT.' },
  chat: { label: 'Chat', description: 'Message the IT help desk and the library.' },
  files: { label: 'Files', description: 'Documents and links the school shares to devices.' },
  cast: { label: 'Screen share', description: 'Join a screen-sharing session an IT admin starts, to get help.' },
} as const
