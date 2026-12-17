import { useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { useTurbineStore } from '../../stores/turbineStore'
import { fitReferenceImage } from '../../utils/referenceFit'
import { Label } from './label'

export default function ReferenceUpload() {
  const applyReference = useTurbineStore(state => state.applyReference)
  const setReference = useTurbineStore(state => state.setReference)
  const preview = useTurbineStore(state => state.referencePreview)
  const note = useTurbineStore(state => state.referenceNote)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(undefined)
    try {
      const fitted = await fitReferenceImage(file)
      applyReference(fitted.model)
      setReference(fitted.previewUrl, fitted.note)
    } catch {
      setError('That image could not be read. Try a JPG or PNG.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Reference photo</Label>
      <label className={`relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-secondary ${busy ? 'pointer-events-none opacity-50' : ''}`}>
        <ImagePlus className="size-3.5" /> {busy ? 'Reading…' : 'Upload photo'}
        <input
          className="absolute inset-0 cursor-pointer opacity-0"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          disabled={busy}
          onChange={event => {
            void onFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </label>
      <p className="text-[11px] leading-relaxed text-muted-foreground">Sets a starting side curve and an Orbital or Glass material. Draw still owns the outline.</p>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {preview && <img src={preview} alt="Uploaded reference" className="h-24 w-full rounded-md border border-border object-cover" />}
      {note && <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  )
}
