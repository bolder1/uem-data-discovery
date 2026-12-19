// Shared IDP-look class groups for the ui/* primitives (see the idp: variant in index.css).

/** IDP focus: a soft blue halo around a blue edge. */
export const IDP_FOCUS = 'idp:focus-visible:ring-4 idp:focus-visible:ring-focus-halo idp:focus-visible:border-primary'

/** IDP pill: 6px corners, tint only (no visible border). Pair with data-slot="pill" so a StatusDot inside hides. */
export const IDP_PILL = 'idp:rounded-md idp:border-transparent'

/** IDP error state: stays red on hover and focus (one extra attribute outranks the hover and focus rules above). */
export const IDP_INVALID = 'idp:aria-invalid:border-destructive idp:aria-invalid:hover:border-destructive idp:aria-invalid:focus-visible:border-destructive idp:aria-invalid:focus-visible:ring-destructive/20'

/** IDP text field / trigger: flat (no shadow), darker edge on hover, placeholder grey, halo on focus. */
export const IDP_FIELD = `idp:shadow-none idp:hover:border-border-strong idp:placeholder:text-text-placeholder ${IDP_FOCUS} ${IDP_INVALID}`

/** IDP stat tile that is also a filter button (a quiet label over the number). Add IDP_FILTER_TILE_ON when chosen. */
export const IDP_FILTER_TILE = 'idp:flex-col idp:items-start idp:justify-start idp:gap-1 idp:rounded-xl idp:border-border idp:bg-card idp:px-5 idp:py-4 idp:hover:border-foreground/20'
/** The chosen filter tile: brand edge and tint, kept on hover. */
export const IDP_FILTER_TILE_ON = 'idp:border-brand idp:bg-brand-50 idp:hover:border-brand'
/** A chosen answer or option (onboarding tiles, starter policies): brand edge and tint, no double ring. */
export const IDP_CHOICE_ON = 'idp:border-brand idp:bg-brand-50 idp:shadow-none'
/** An unchosen answer or option: a quiet border on hover. */
export const IDP_CHOICE_OFF = 'idp:hover:border-foreground/20'
/** A tile's label: 14px, tertiary grey. */
export const IDP_TILE_LABEL = 'idp:text-sm idp:font-normal idp:text-text-tertiary'
/** A tile's number: 28px, in the text colour whatever tone the Current look gives it. */
export const IDP_TILE_VALUE = 'idp:text-[28px] idp:leading-tight idp:font-semibold idp:text-foreground'
