import { cn } from "@/lib/utils"

// Class builders for the portalled parts, exported so tests can read them (a portal renders nothing on the server).
export const sheetOverlayClass = (className?: string) =>
  cn(
    "fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 idp:bg-foreground/40",
    className
  )

export type SheetSide = "top" | "right" | "bottom" | "left"
export const sheetContentClass = (side: SheetSide, className?: string) =>
  cn(
    "fixed z-50 flex flex-col gap-4 bg-background shadow-lg transition ease-in-out data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:duration-500 idp:shadow-[0_16px_48px_rgba(33,37,41,0.18)]",
    side === "right" &&
      "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-(--sheet-w) idp:border-l-0",
    side === "left" &&
      "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
    side === "top" &&
      "inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
    side === "bottom" &&
      "inset-x-0 bottom-0 h-auto border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
    className
  )

export const SHEET_CLOSE_CLASS =
  "absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-secondary idp:inline-flex idp:size-ctl-sm idp:items-center idp:justify-center idp:rounded-md idp:opacity-100 idp:text-text-tertiary idp:hover:bg-accent idp:hover:text-foreground"
