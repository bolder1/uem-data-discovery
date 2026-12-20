// Organization's section cards each save on their own. Under IDP only one Save
// on the page is solid: the one in the card that was opened first.

/** The cards that save on their own. */
export type OrgCard = 'profile' | 'session'

export function solidSave(owner: OrgCard | null, me: OrgCard): 'default' | 'outline' {
  return owner === null || owner === me ? 'default' : 'outline'
}
