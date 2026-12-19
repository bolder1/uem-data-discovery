// Shell class strings, kept apart so tests can pin them (the shell needs providers to render).
// IDP-look changes go through tokens (--rail-w, --topbar-h) or idp: classes; Current is these strings minus idp:.

export const RAIL_CLASS = 'hidden h-svh w-(--rail-w) shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex'
export const RAIL_BRAND_CLASS = 'flex h-(--topbar-h) shrink-0 items-center gap-2.5 border-b border-sidebar-border px-5'
export const TOPBAR_CLASS = 'sticky top-0 z-20 flex h-(--topbar-h) items-center gap-3 border-b bg-card/80 px-4 backdrop-blur sm:gap-4 sm:px-6'
export const PAGE_CLASS = 'mx-auto flex w-full flex-1 flex-col px-4 py-7 sm:px-6 idp:px-8 idp:pt-8 idp:pb-14'
/** The selected row in the Proposed nav (top-level link or child). */
export const NAV_ACTIVE_CLASS = 'bg-sidebar-accent font-medium text-sidebar-accent-foreground idp:rounded-l-none idp:shadow-[inset_3px_0_0_var(--color-primary)]'

/** The page footer bar's classes, apart so tests can pin them (the bar itself renders through a portal). */
export function footerClasses({ wide, compact }: { wide?: boolean; compact?: boolean }) {
  return {
    // IDP look: the save bar — hairline, soft upward shadow, 16px padding, sides on the page's 32px, buttons ≥148px.
    outer: 'border-t bg-card idp:border-border-subtle idp:shadow-[0_-4px_16px_rgb(0_0_0/0.06)]',
    inner: `mx-auto flex w-full items-center gap-3 px-4 sm:px-6 ${compact ? 'h-12' : 'h-16'} ${wide ? '' : 'max-w-7xl'} idp:h-auto idp:py-4 idp:px-8 idp:gap-4 idp:[&_[data-slot=button]]:min-w-37`,
  }
}
