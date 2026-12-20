/**
 * True when something other than the search narrows a list. The search shows as a chip
 * keyed 'q', so counting chips alone would offer "Clear search and filters" for a search.
 */
export const narrowedByFilters = (chips: { key: string }[]) => chips.some((c) => c.key !== 'q')
