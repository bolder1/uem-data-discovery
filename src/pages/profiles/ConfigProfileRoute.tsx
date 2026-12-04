// The configuration profile page (the builder: Details → Settings → Assign).
import { useParams } from 'react-router-dom'
import { ConfigProfileEditorV2 } from './ConfigProfileEditorV2'

export function ConfigProfileRoute() {
  // Keyed by profile so switching profiles starts a fresh draft.
  const { profileId = 'new' } = useParams()
  return <ConfigProfileEditorV2 key={profileId} />
}
