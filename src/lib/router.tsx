// react-router-dom, console-aware. Pages import their router pieces from here, so the same
// page works in both consoles: an absolute link such as "/devices/42" stays "/devices/42" in
// Today and becomes "/p/devices/42" in Proposed. Everything else is react-router-dom as is.
/* oxlint-disable react/only-export-components -- a re-export module, not a component file */
import { forwardRef, useCallback } from 'react'
import {
  Link as RRLink,
  Navigate as RRNavigate,
  NavLink as RRNavLink,
  useNavigate as rrUseNavigate,
  type LinkProps,
  type NavigateFunction,
  type NavigateOptions,
  type NavigateProps,
  type NavLinkProps,
  type To,
} from 'react-router-dom'
import { consoleTo, useConsoleVersion } from './consoleVersion'

export * from 'react-router-dom'

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, ...rest }, ref) {
  const version = useConsoleVersion()
  return <RRLink ref={ref} to={consoleTo(version, to)} {...rest} />
})

export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink({ to, ...rest }, ref) {
  const version = useConsoleVersion()
  return <RRNavLink ref={ref} to={consoleTo(version, to)} {...rest} />
})

export function Navigate({ to, ...rest }: NavigateProps) {
  const version = useConsoleVersion()
  return <RRNavigate to={consoleTo(version, to)} {...rest} />
}

export function useNavigate(): NavigateFunction {
  const navigate = rrUseNavigate()
  const version = useConsoleVersion()
  return useCallback(
    ((to: To | number, options?: NavigateOptions) =>
      typeof to === 'number' ? navigate(to) : navigate(consoleTo(version, to), options)) as NavigateFunction,
    [navigate, version],
  )
}
