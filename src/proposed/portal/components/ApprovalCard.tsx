import { Link, useNavigate } from '@/lib/router'
import { motion, useMotionValue, useTransform, type PanInfo } from 'motion/react'
import { Check, Eye } from 'lucide-react'
import { useStore } from '@/proposed/portal/lib/store'
import { useAuth } from '@/proposed/portal/lib/auth'
import { timeAgo } from '@/proposed/portal/lib/format'
import type { AppRequest } from '@/proposed/portal/lib/types'
import { Button } from '@/components/ui/button'
import { AppLogo } from './AppLogo'

const SWIPE = 110 // px past which a swipe commits

/**
 * A pending request the admin can act on in place.
 * Mouse: Approve / Review buttons. Touch: swipe right to approve, left to open the review.
 * Deny always goes through the review page because it needs a note for the user.
 */
export function ApprovalCard({ request: r }: { request: AppRequest }) {
  const { devices, decideRequest } = useStore()
  const { user } = useAuth()
  const nav = useNavigate()
  const d = devices.find((x) => x.id === r.deviceId)
  const reason = typeof r.answers['f-reason'] === 'string' ? (r.answers['f-reason'] as string) : ''
  const x = useMotionValue(0)
  const approveOpacity = useTransform(x, [0, SWIPE], [0, 1])
  const reviewOpacity = useTransform(x, [-SWIPE, 0], [1, 0])

  const approve = () => decideRequest(r.id, 'approved', '', user?.name ?? 'School admin')
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > SWIPE) approve()
    else if (info.offset.x < -SWIPE) nav(`/p/portal/approvals/${r.id}`)
  }

  const role = d?.audience === 'teacher' ? 'Teacher' : 'Student'
  const initials = d?.user.split(' ').map((w) => w[0]).join('').slice(0, 2)

  return (
    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} className="relative overflow-hidden">
      {/* What the swipe will do, revealed underneath */}
      <motion.div style={{ opacity: approveOpacity }} className="absolute inset-0 flex items-center bg-blue-600 pl-6 text-sm font-medium text-white"><Check className="mr-2 size-5" /> Approve</motion.div>
      <motion.div style={{ opacity: reviewOpacity }} className="absolute inset-0 flex items-center justify-end bg-slate-800 pr-6 text-sm font-medium text-white">Review <Eye className="ml-2 size-5" /></motion.div>

      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.6}
        style={{ x, touchAction: 'pan-y' }}
        onDragEnd={onDragEnd}
        className="group relative flex flex-wrap items-center gap-x-4 gap-y-3 bg-white px-5 py-4 transition-colors hover:bg-slate-50/80"
      >
        <AppLogo name={r.appName} size={40} />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-2 text-sm">
            <span className="font-semibold text-slate-900">{r.appName}</span>
            <span className="text-xs text-slate-400">{r.inCatalog ? 'In catalog' : 'New app'}</span>
          </p>
          {reason && <p className="mt-0.5 line-clamp-2 text-sm text-slate-600 sm:line-clamp-1">{reason}</p>}
          <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
            <span className="flex size-[18px] items-center justify-center rounded-full bg-slate-200 text-[9px] font-semibold text-slate-600">{initials}</span>
            <span className="font-medium text-slate-700">{d?.user}</span>
            <span className="text-slate-300">·</span>{role}
            <span className="text-slate-300">·</span>{d?.name}
            <span className="text-slate-300">·</span>{timeAgo(r.createdAt)}
          </p>
        </div>
        {/* On phones the actions sit full-width under the text, in thumb reach */}
        <div className="flex shrink-0 gap-1.5 max-sm:w-full max-sm:[&>*]:h-10 max-sm:[&>*]:flex-1">
          <Button variant="ghost" size="sm" className="text-slate-600" asChild><Link to={`/p/portal/approvals/${r.id}`}>Review</Link></Button>
          <Button size="sm" onClick={approve}><Check /> Approve</Button>
        </div>
      </motion.div>
    </motion.div>
  )
}
