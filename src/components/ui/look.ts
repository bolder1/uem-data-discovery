// Shared IDP-look class groups for the ui/* primitives (see the idp: variant in index.css).

/** IDP focus: a soft blue halo around a blue edge. */
export const IDP_FOCUS = 'idp:focus-visible:ring-4 idp:focus-visible:ring-focus-halo idp:focus-visible:border-primary'

/** IDP pill: 6px corners, tint only (no visible border). Pair with data-slot="pill" so a StatusDot inside hides. */
export const IDP_PILL = 'idp:rounded-md idp:border-transparent'

/** IDP error state: stays red on hover and focus (one extra attribute outranks the hover and focus rules above). */
export const IDP_INVALID = 'idp:aria-invalid:border-destructive idp:aria-invalid:hover:border-destructive idp:aria-invalid:focus-visible:border-destructive idp:aria-invalid:focus-visible:ring-destructive/20'

/** IDP text field / trigger: flat (no shadow), darker edge on hover, placeholder grey, halo on focus. */
export const IDP_FIELD = `idp:shadow-none idp:hover:border-border-strong idp:placeholder:text-text-placeholder ${IDP_FOCUS} ${IDP_INVALID}`
