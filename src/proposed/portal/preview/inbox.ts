import { useSyncExternalStore } from 'react'
import type { Audience } from '@/proposed/portal/lib/types'

/*
 * Demo data for the parts of the portal that come from the native miniOrange MDM app:
 * notifications (admin broadcasts), chat threads, managed files and screen-share sessions.
 * Kept in one tiny external store so the nav badges and the pages read the same state.
 */

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString()

export type NoticeKind = 'announcement' | 'alert' | 'update' | 'app'
export interface Notice {
  id: string
  kind: NoticeKind
  title: string
  body: string
  from: string
  at: string
  read: boolean
  audience?: Audience[]
}

export interface ChatMessage { id: string; from: 'me' | 'them'; text: string; at: string }
export interface ChatThread {
  id: string
  name: string
  role: string
  tone: string // avatar colour
  online: boolean
  messages: ChatMessage[]
  unread: number
  audience?: Audience[]
}

export type CastStatus = 'available' | 'joining' | 'live' | 'none'
export interface CastPast { id: string; admin: string; at: string; minutes: number; status: 'ended' | 'suspended' }

interface InboxState {
  notices: Notice[]
  threads: ChatThread[]
  typing: string | null
  cast: { status: CastStatus; admin: string; startedAt: string | null }
  castHistory: CastPast[]
}

const initial = (): InboxState => ({
  notices: [
    { id: 'n1', kind: 'alert', title: 'Exam mode on Friday', body: 'From 9:00 to 12:00 on Friday, devices in Year 10 and 11 switch to exam mode. Only the exam app and the calculator will open. Charge your device the night before.', from: 'Exams office', at: ago(35), read: false, audience: ['student'] },
    { id: 'n2', kind: 'update', title: 'iPadOS 18.2 installs tonight', body: 'Leave your iPad on charge and connected to Wi-Fi tonight. The update installs between 1:00 and 4:00 and takes about 20 minutes. Your files and apps stay as they are.', from: 'IT Admin', at: ago(180), read: false },
    { id: 'n3', kind: 'announcement', title: 'Staff training: Apple Classroom', body: 'A 30-minute session on Wednesday at 15:30 in the library. We will cover locking screens, opening apps for the class and sharing work to the projector.', from: 'Digital learning team', at: ago(60 * 5), read: false, audience: ['teacher'] },
    { id: 'n4', kind: 'app', title: 'Desmos is now in the catalog', body: 'Desmos Graphing was added to the App Catalog after several requests. Open Apps to install it.', from: 'IT Admin', at: ago(60 * 26), read: true },
    { id: 'n5', kind: 'announcement', title: 'School Wi-Fi maintenance', body: 'GreenwoodSecure will be down on Saturday from 8:00 to 10:00 for maintenance. Downloads and syncs will resume after.', from: 'IT Admin', at: ago(60 * 50), read: true },
    { id: 'n6', kind: 'alert', title: 'Phishing email going around', body: 'Some students got an email asking them to “verify their school account”. Don’t click the link. Report it to the help desk in Chat.', from: 'IT security', at: ago(60 * 72), read: true },
  ],
  threads: [
    {
      id: 't-it', name: 'IT Help Desk', role: 'Usually replies in a few minutes', tone: '#2563eb', online: true, unread: 1,
      messages: [
        { id: 'm1', from: 'them', text: 'Hi! This is the Greenwood IT help desk. Ask us anything about your device, apps or Wi-Fi.', at: ago(60 * 24) },
        { id: 'm2', from: 'me', text: 'My Wi-Fi keeps dropping in the science block.', at: ago(60 * 23) },
        { id: 'm3', from: 'them', text: 'Thanks, we’ve added a new access point there. Can you let us know if it’s better today?', at: ago(50) },
      ],
    },
    {
      id: 't-lib', name: 'School Library', role: 'Open 8:00 – 16:30', tone: '#7c3aed', online: false, unread: 0,
      messages: [
        { id: 'm4', from: 'them', text: 'Your e-book “Animal Farm” is due back on Monday. Reply here if you need more time.', at: ago(60 * 30) },
      ],
    },
    {
      id: 't-dl', name: 'Digital Learning Team', role: 'Classroom tech support', tone: '#c2410c', online: true, unread: 0, audience: ['teacher'],
      messages: [
        { id: 'm5', from: 'them', text: 'Your Apple Classroom class “8B Science” is set up. Students will see it next time they sync.', at: ago(60 * 8) },
      ],
    },
  ],
  typing: null,
  cast: { status: 'available', admin: 'Priya (IT Admin)', startedAt: null },
  castHistory: [
    { id: 'c1', admin: 'Priya (IT Admin)', at: ago(60 * 24 * 3), minutes: 12, status: 'ended' },
    { id: 'c2', admin: 'Daniel (IT Admin)', at: ago(60 * 24 * 9), minutes: 3, status: 'suspended' },
  ],
})

let state = initial()
const listeners = new Set<() => void>()
const set = (fn: (s: InboxState) => InboxState) => { state = fn(state); listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }

export function useInbox() {
  return useSyncExternalStore(subscribe, () => state)
}

const forRole = (who: Audience) => (x: { audience?: Audience[] }) => !x.audience || x.audience.includes(who)
export const noticesFor = (s: InboxState, who: Audience) => s.notices.filter(forRole(who))
export const threadsFor = (s: InboxState, who: Audience) => s.threads.filter(forRole(who))
export const unreadNotices = (s: InboxState, who: Audience) => noticesFor(s, who).filter((n) => !n.read).length
export const unreadChats = (s: InboxState, who: Audience) => threadsFor(s, who).reduce((n, t) => n + t.unread, 0)

export const inbox = {
  markRead: (id: string) => set((s) => ({ ...s, notices: s.notices.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
  markAllRead: (who: Audience) => set((s) => ({ ...s, notices: s.notices.map((n) => (forRole(who)(n) ? { ...n, read: true } : n)) })),
  openThread: (id: string) => set((s) => ({ ...s, threads: s.threads.map((t) => (t.id === id ? { ...t, unread: 0 } : t)) })),
  send: (threadId: string, text: string) => {
    const msg: ChatMessage = { id: crypto.randomUUID(), from: 'me', text, at: new Date().toISOString() }
    set((s) => ({ ...s, threads: s.threads.map((t) => (t.id === threadId ? { ...t, messages: [...t.messages, msg] } : t)) }))
    const t = state.threads.find((x) => x.id === threadId)
    if (!t?.online) return
    // The help desk "types", then answers, so the thread feels alive in a demo.
    setTimeout(() => set((s) => ({ ...s, typing: threadId })), 700)
    setTimeout(() => {
      const reply: ChatMessage = { id: crypto.randomUUID(), from: 'them', text: autoReply(text), at: new Date().toISOString() }
      set((s) => ({ ...s, typing: null, threads: s.threads.map((x) => (x.id === threadId ? { ...x, messages: [...x.messages, reply] } : x)) }))
    }, 2600)
  },
  joinCast: () => {
    set((s) => ({ ...s, cast: { ...s.cast, status: 'joining' } }))
    setTimeout(() => set((s) => ({ ...s, cast: { ...s.cast, status: 'live', startedAt: new Date().toISOString() } })), 1800)
  },
  leaveCast: () =>
    set((s) => ({
      ...s,
      cast: { ...s.cast, status: 'none', startedAt: null },
      castHistory: [{ id: crypto.randomUUID(), admin: s.cast.admin, at: new Date().toISOString(), minutes: Math.max(1, Math.round((Date.now() - Date.parse(s.cast.startedAt ?? new Date().toISOString())) / 60000)), status: 'ended' }, ...s.castHistory],
    })),
  /** Demo control: an admin starts a new session. */
  startCastDemo: () => set((s) => ({ ...s, cast: { status: 'available', admin: 'Priya (IT Admin)', startedAt: null } })),
}

function autoReply(text: string) {
  const t = text.toLowerCase()
  if (/wifi|wi-fi|internet|network/.test(t)) return 'Thanks. Try forgetting GreenwoodSecure in Settings and joining again. If it still drops, tell us the room and we’ll check the access point.'
  if (/password|login|sign in|account/.test(t)) return 'For account and password help, come to the IT office in room B12, or we can start a screen-share session to help you now.'
  if (/app|install|download/.test(t)) return 'If the app isn’t in Apps, you can ask for it from Requests. We review requests every school day.'
  return 'Thanks for your message. Someone from the help desk will look at this shortly.'
}

/* Managed files: what the school pushes to the device. */
export type FileKind = 'folder' | 'pdf' | 'doc' | 'sheet' | 'slides' | 'image' | 'video' | 'audio' | 'archive' | 'link'
/** `owner` on a folder names who shares it; everything inside inherits it unless it sets its own. */
export interface ManagedFile { id: string; name: string; kind: FileKind; size?: string; updated: string; children?: ManagedFile[]; url?: string; audience?: Audience[]; owner?: string }

const D = 60 * 24
const file = (id: string, name: string, kind: FileKind, size: string, minutesAgo: number, extra: Partial<ManagedFile> = {}): ManagedFile => ({ id, name, kind, size, updated: ago(minutesAgo), ...extra })
const folder = (id: string, name: string, minutesAgo: number, children: ManagedFile[], extra: Partial<ManagedFile> = {}): ManagedFile => ({ id, name, kind: 'folder', updated: ago(minutesAgo), children, ...extra })

/** Eleven years of past papers: a folder with many files, to test long lists and sorting. */
const PAST_PAPERS: ManagedFile[] = Array.from({ length: 11 }, (_, i) => 2025 - i).flatMap((y, i) => [
  file(`f-pp-${y}-1`, `GCSE Maths ${y} – Paper 1 (Non-calculator).pdf`, 'pdf', `${(1.1 + (i % 4) * 0.3).toFixed(1)} MB`, D * (30 + i * 365)),
  file(`f-pp-${y}-2`, `GCSE Maths ${y} – Paper 2 (Calculator).pdf`, 'pdf', `${(1.3 + (i % 3) * 0.4).toFixed(1)} MB`, D * (30 + i * 365)),
  file(`f-pp-${y}-m`, `GCSE Maths ${y} – Mark scheme.pdf`, 'pdf', `${640 + i * 20} KB`, D * (29 + i * 365), { audience: ['teacher'] }),
])

export const FILES: ManagedFile[] = [
  folder('f-classes', 'Classes', 60 * 3, [
    folder('f-sci', 'Science', 60 * 6, [
      folder('f-y8', 'Year 8', 60 * 6, [
        folder('f-8b', '8B', 60 * 6, [
          folder('f-u3', 'Unit 3 – Forces and motion', 60 * 6, [
            folder('f-u3-l', 'Lessons', 60 * 6, [
              file('f-s1', 'Forces and motion.key', 'slides', '8.4 MB', 60 * 6),
              file('f-l1', 'Lesson 1 – What is a force.key', 'slides', '6.2 MB', D * 12),
              file('f-l2', 'Lesson 2 – Balanced and unbalanced forces.key', 'slides', '7.9 MB', D * 10),
              file('f-l3', 'Lesson 3 – Friction.key', 'slides', '5.1 MB', D * 7),
              file('f-l4', 'Lesson 4 – Speed, distance and time.key', 'slides', '9.6 MB', D * 3),
              file('f-l5', 'Lesson notes.docx', 'doc', '48 KB', D * 3),
            ]),
            folder('f-u3-p', 'Practicals', 60 * 30, [
              folder('f-w1', 'Week 1 – Friction', D * 7, [
                file('f-s2', 'Lab safety worksheet.docx', 'doc', '96 KB', 60 * 30),
                file('f-w1b', 'Friction results.xlsx', 'sheet', '22 KB', D * 7),
                file('f-w1c', 'Setup photo.jpg', 'image', '3.2 MB', D * 7),
              ]),
              folder('f-w2', 'Week 2 – Speed ramps', D * 3, [
                file('f-w2a', 'Ramp experiment.mov', 'video', '1.2 GB', D * 3),
                file('f-w2b', 'Results template.xlsx', 'sheet', '18 KB', D * 3),
                // Same name as in Week 1, on purpose: search shows the folder to tell them apart
                file('f-w2c', 'Lab safety worksheet.docx', 'doc', '96 KB', D * 3),
              ]),
              folder('f-w3', 'Week 3 – Pendulums', 60 * 2, []),
            ]),
            folder('f-u3-a', 'Assessment', D * 2, [
              file('f-a1', 'Unit test – Forces.pdf', 'pdf', '310 KB', D * 2),
              file('f-a2', 'Mark scheme – Unit test.pdf', 'pdf', '120 KB', D * 2, { audience: ['teacher'] }),
              file('f-a3', 'Grade boundaries.xlsx', 'sheet', '12 KB', D * 2, { audience: ['teacher'] }),
            ]),
          ]),
          folder('f-u4', 'Unit 4 – Electricity', D, []),
          file('f-s3', 'Field trip photos', 'image', '14 MB', D * 4),
        ], { owner: 'Mr Patel' }),
        folder('f-8c', '8C', D * 5, [
          file('f-8c1', 'Seating plan.xlsx', 'sheet', '9 KB', D * 5),
          file('f-8c2', 'Parents evening notes.docx', 'doc', '31 KB', D * 9),
        ], { owner: 'Mr Patel', audience: ['teacher'] }),
      ]),
      folder('f-y10', 'Year 10', D * 6, [
        folder('f-chem', 'Chemistry', D * 6, [
          file('f-c1', 'Periodic table.pdf', 'pdf', '2 KB', D * 6),
          file('f-c2', 'Bonding revision guide.pdf', 'pdf', '4.7 MB', D * 14),
          file('f-c3', 'Titration walkthrough.mp4', 'video', '486 MB', D * 20),
        ], { owner: 'Dr Chen' }),
      ]),
    ], { owner: 'Science department' }),
    folder('f-maths', 'Maths', D * 2, [
      folder('f-pp', 'Past papers', D * 30, PAST_PAPERS),
      file('f-m1', 'Formula sheet.pdf', 'pdf', '88 KB', D * 2),
      file('f-m2', 'Homework tracker.xlsx', 'sheet', '41 KB', 60 * 3),
    ], { owner: 'Ms Rivera' }),
    folder('f-eng', 'English', D * 1, [
      file('f-e1', 'Reading list 2026.docx', 'doc', '27 KB', D * 1),
      folder('f-audio', 'Audiobooks', D * 45, [
        file('f-e2', 'Of Mice and Men – Chapter 1.m4a', 'audio', '38 MB', D * 45),
        file('f-e3', 'Of Mice and Men – Chapter 2.m4a', 'audio', '41 MB', D * 45),
        file('f-e4', 'Of Mice and Men – Chapter 3.m4a', 'audio', '36 MB', D * 44),
      ]),
    ], { owner: 'Mrs Okafor' }),
    folder('f-art', 'Art', D * 16, [
      folder('f-port', 'Portfolio examples', D * 16, Array.from({ length: 9 }, (_, i) => file(`f-pe${i}`, `Example ${i + 1}.jpg`, 'image', `${(2 + i * 0.4).toFixed(1)} MB`, D * (16 + i)))),
    ], { owner: 'Mr Silva' }),
  ]),
  folder('f-time', 'Timetables', D * 2, [
    file('f-t1', 'Year 10 timetable – Term 2.pdf', 'pdf', '220 KB', D * 2, { audience: ['student'] }),
    file('f-t2', 'Exam timetable – December.pdf', 'pdf', '180 KB', D * 5),
    file('f-t3', 'Staff duty rota.xlsx', 'sheet', '64 KB', D, { audience: ['teacher'] }),
    folder('f-tarch', 'Archive', D * 200, [
      folder('f-t24', '2024–25', D * 200, [
        file('f-t24a', 'Year 9 timetable – Term 1.pdf', 'pdf', '210 KB', D * 420),
        file('f-t24b', 'Year 9 timetable – Term 2.pdf', 'pdf', '214 KB', D * 330),
        file('f-t24c', 'Year 9 timetable – Term 3.pdf', 'pdf', '205 KB', D * 240),
      ]),
    ]),
  ], { owner: 'Exams office' }),
  folder('f-hand', 'Handbooks', D * 20, [
    file('f-h1', 'Device acceptable use policy.pdf', 'pdf', '410 KB', D * 20),
    file('f-h2', 'Student handbook 2026.pdf', 'pdf', '2.1 MB', D * 40, { audience: ['student'] }),
    file('f-h3', 'Staff handbook 2026.pdf', 'pdf', '2.8 MB', D * 40, { audience: ['teacher'] }),
    folder('f-pol', 'Policies', D * 60, [
      file('f-p1', 'Safeguarding.pdf', 'pdf', '520 KB', D * 60),
      file('f-p2', 'Online safety.pdf', 'pdf', '340 KB', D * 90),
      file('f-p3', 'Data protection and privacy notice for students, parents and carers (2026 edition, replaces all earlier versions).pdf', 'pdf', '1.4 MB', D * 120),
    ]),
  ], { owner: 'School office' }),
  folder('f-setup', 'Software and setup', D * 9, [
    file('f-z1', 'Classroom printer drivers.zip', 'archive', '312 MB', D * 9),
    file('f-z2', 'Printer setup guide.pdf', 'pdf', '640 KB', D * 9),
    { id: 'f-help', name: 'IT help centre', kind: 'link', url: 'https://help.greenwood.example', updated: ago(D * 30) },
  ]),
  folder('f-drop', 'Submissions', 60 * 1, [], { owner: 'Your teachers' }),
  { id: 'f-cal', name: 'School calendar', kind: 'link', url: 'https://calendar.greenwood.example', updated: ago(D * 8) },
  file('f-wifi', 'How to connect to school Wi-Fi.pdf', 'pdf', '150 KB', D * 60),
  file('f-new', 'Welcome back – start of term letter.pdf', 'pdf', '96 KB', 2),
  file('f-fam', 'Guidance for families on using school-managed devices at home, including parental controls and screen time (updated December 2026).pdf', 'pdf', '1.8 MB', D * 3),
]

export function filesFor(list: ManagedFile[], who: Audience): ManagedFile[] {
  return list.filter(forRole(who)).map((f) => (f.children ? { ...f, children: filesFor(f.children, who) } : f))
}
