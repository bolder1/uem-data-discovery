// Shell class strings, kept apart so tests can pin them (the shell needs providers to render).
// IDP-look changes go through tokens (--rail-w, --topbar-h) or idp: classes; Current is these strings minus idp:.

export const RAIL_CLASS = 'hidden h-svh w-[260px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex'
export const RAIL_BRAND_CLASS = 'flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-5'
export const TOPBAR_CLASS = 'sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur sm:gap-4 sm:px-6'
export const PAGE_CLASS = 'mx-auto flex w-full flex-1 flex-col px-4 py-7 sm:px-6'
/** The selected row in the Proposed nav (top-level link or child). */
export const NAV_ACTIVE_CLASS = 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
