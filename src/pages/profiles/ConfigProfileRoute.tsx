// The configuration profile page (the builder: Details → Settings → Assign).
import { useState } from 'react'
import { useParams, useSearchParams } from '@/lib/router'
import { useConsoleVersion } from '@/lib/consoleVersion'
import { findTemplate } from '@/data/policyTemplates'
import { SaveAsTemplateSheet } from '@/proposed/templates/SaveAsTemplateSheet'
import { useTemplates } from '@/proposed/templates/useTemplates'
import { useToast } from '@/components/devices/shared'
import { ConfigProfileEditorV2 } from './ConfigProfileEditorV2'

export function ConfigProfileRoute() {
  // Keyed by profile so switching profiles starts a fresh draft.
  const { profileId = 'new' } = useParams()
  return useConsoleVersion() === 'proposed'
    ? <ProposedProfileRoute key={profileId} isNew={profileId === 'new'} />
    : <ConfigProfileEditorV2 key={profileId} />
}

/** Proposed adds templates: start from one (?template=<id>) and save a profile as one. */
function ProposedProfileRoute({ isNew }: { isNew: boolean }) {
  const [params] = useSearchParams()
  const { saveFrom } = useTemplates()
  const { toast, node } = useToast()
  const [saving, setSaving] = useState<{ keys: string[]; name: string } | null>(null)
  const t = isNew ? findTemplate(params.get('template')) : undefined
  const from = t?.platform === 'apple' ? t : undefined
  return (
    <>
      <ConfigProfileEditorV2
        initialPayloadKeys={from?.apple}
        startedFrom={from?.name}
        onSaveAsTemplate={(keys, name) => setSaving({ keys, name })}
      />
      <SaveAsTemplateSheet
        open={!!saving}
        onOpenChange={(o) => !o && setSaving(null)}
        defaultName={saving?.name ?? ''}
        what="profile"
        onSave={(name, summary) => {
          saveFrom(name, summary || `${saving!.keys.length} settings`, { platform: 'apple', category: 'Yours', apple: saving!.keys })
          setSaving(null)
          toast(`Saved “${name}” to your templates`)
        }}
      />
      {node}
    </>
  )
}
