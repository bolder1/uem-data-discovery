import { useState } from "react";
import { Outlet, useMatches } from "react-router-dom";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { PageFooterSlot } from "@/components/layout/PageFooter";
import {
  ProposedRail,
  ProposedRailNav,
  type HiddenSections,
} from "./ProposedRail";
import { ProposedTopbar } from "./ProposedTopbar";
import { SearchDialog } from "../search/SearchDialog";
import { useAppliedAppearance } from "../appearance/appearance";
import { PortalProvider } from "../portal/lib/store";
import { SettingsProvider } from "../settings/SettingsProvider";
import { useSetting } from "../settings/settingsContext";

const NONE: HiddenSections = new Set();
const NO_PORTAL: HiddenSections = new Set(["portal"]);

/** The Proposed console's frame: same geometry as Today's AppShell, its own rail and top bar. */
export function ProposedShell() {
  return (
    <SettingsProvider>
      <PortalProvider>
        <ShellFrame />
      </PortalProvider>
    </SettingsProvider>
  );
}

function ShellFrame() {
  useAppliedAppearance();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const wide = useMatches().some(
    (m) => (m.handle as { wide?: boolean } | undefined)?.wide,
  );
  // Settings › Self-service portal off: its pages leave the rail.
  const hidden = useSetting<boolean>("enablePortal") ? NONE : NO_PORTAL;

  return (
      <div
        className="flex h-svh overflow-hidden bg-background"
        data-console="proposed"
      >
        <ProposedRail hidden={hidden} />

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-[280px] gap-0 p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex h-full flex-col">
              <ProposedRailNav
                hidden={hidden}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <ProposedTopbar
            onMenuClick={() => setMobileOpen(true)}
            onSearch={() => setSearchOpen(true)}
          />
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <div
              className={cn(
                "mx-auto flex w-full flex-1 flex-col px-4 py-7 sm:px-6",
                !wide && "max-w-7xl",
              )}
            >
              <Outlet />
            </div>
          </main>
          <PageFooterSlot />
        </div>
        <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      </div>
  );
}
