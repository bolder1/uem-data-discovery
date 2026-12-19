import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useStore } from '@/proposed/portal/lib/store'
import { timeAgo } from '@/proposed/portal/lib/format'
import type { Platform } from '@/proposed/portal/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PageHeader, PlatformIcon, StatusPill } from '@/proposed/portal/components/common'

export function Devices() {
  const { devices, latest, syncDevice } = useStore()
  const [platform, setPlatform] = useState<Platform | 'all'>('all')
  const rows = devices.filter((d) => platform === 'all' || d.platform === platform)
  const behind = devices.filter((d) => d.syncedVersion < latest.version)

  return (
    <>
      <PageHeader
        title="Devices"
        description="Managed Macs, iPads and iPhones running the portal, and which settings version each one has."
        actions={
          <Button variant="outline" disabled={behind.length === 0} onClick={() => behind.forEach((d) => syncDevice(d.id))}>
            <RefreshCw /> Ask {behind.length || 'all'} to sync
          </Button>
        }
      />
      <div className="mb-3 flex gap-1.5">
        {(['all', 'macOS', 'iPadOS', 'iOS'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPlatform(p)}
            className={cn('rounded-full px-3 py-1 text-sm font-medium transition-colors', platform === p ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50')}
          >
            {p === 'all' ? 'All' : p} <span className="tabular-nums opacity-70">{p === 'all' ? devices.length : devices.filter((d) => d.platform === p).length}</span>
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Device</TableHead>
              <TableHead>User</TableHead>
              <TableHead>OS</TableHead>
              <TableHead>Portal settings</TableHead>
              <TableHead>Last sync</TableHead>
              <TableHead className="w-24 text-center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((d) => {
              const current = d.syncedVersion === latest.version
              return (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-gray-100 text-gray-600"><PlatformIcon platform={d.platform} className="size-4" /></span>
                      <div>
                        <p className="font-medium text-gray-900">{d.name}</p>
                        <p className="text-xs text-gray-500">{d.model}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-gray-800">{d.user}</p>
                    <p className="text-xs text-gray-500">{d.group}</p>
                  </TableCell>
                  <TableCell className="tabular-nums text-gray-600">{d.platform} {d.osVersion}</TableCell>
                  <TableCell>
                    {current ? <StatusPill tone="green">Up to date · v{d.syncedVersion}</StatusPill> : <StatusPill tone="amber">v{d.syncedVersion}, waiting for v{latest.version}</StatusPill>}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 text-gray-600">
                      <span className={cn('size-1.5 rounded-full', d.online ? 'bg-success-500' : 'bg-gray-300')} />
                      {timeAgo(d.lastSync)}{!d.online && ' · offline'}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button variant="ghost" size="sm" disabled={current} onClick={() => syncDevice(d.id)}>Sync</Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-xs text-gray-500">“Sync” simulates the MDM push. In the product, devices also check in on their own schedule.</p>
    </>
  )
}
