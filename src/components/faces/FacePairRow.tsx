import { useState } from 'react'
import { Trash2, UserCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppStore, type FacePair } from '@/store/appStore'
import { api } from '@/api/client'
import { TargetFaceDialog } from './TargetFaceDialog'
import { SourceFaceDialog } from './SourceFaceDialog'
import { cn } from '@/lib/utils'

interface Props { pair: FacePair; onRemove: () => void }

export function FacePairRow({ pair, onRemove }: Props) {
  const { inputFaces, facePairs, setFacePairs, setSelectedFaceId, selectedFaceId } = useAppStore()
  const [showTargetDialog, setShowTargetDialog] = useState(false)
  const [showSourceDialog, setShowSourceDialog] = useState(false)

  const sourceFace = inputFaces.find(f => f.face_id === pair.sourceFaceId)
  const isActive = pair.targetFaceId !== null && selectedFaceId === pair.targetFaceId

  const handleRowClick = () => {
    if (pair.targetFaceId) {
      setSelectedFaceId(pair.targetFaceId)
    }
  }

  const handleSelectTarget = (faceId: string) => {
    setFacePairs(facePairs.map(p => p.id === pair.id ? { ...p, targetFaceId: faceId } : p))
    setSelectedFaceId(faceId)
    if (pair.sourceFaceId) api.assignInput(faceId, pair.sourceFaceId).catch(() => {})
    setShowTargetDialog(false)
  }

  const handleSelectSource = (faceId: string) => {
    setFacePairs(facePairs.map(p => p.id === pair.id ? { ...p, sourceFaceId: faceId } : p))
    if (pair.targetFaceId) api.assignInput(pair.targetFaceId, faceId).catch(() => {})
    setShowSourceDialog(false)
  }

  return (
    <>
      <div
        onClick={handleRowClick}
        className={cn(
          'bg-muted/50 border rounded-lg p-2 flex flex-col gap-2 transition-colors',
          pair.targetFaceId ? 'cursor-pointer' : 'cursor-default',
          isActive
            ? 'border-primary ring-1 ring-primary bg-primary/5'
            : 'hover:border-border/80',
        )}
      >
        <div className="flex items-center gap-3">
          {/* Source */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-muted-foreground">Source</span>
            <button
              onClick={(e) => { e.stopPropagation(); setShowSourceDialog(true) }}
              className="size-16 rounded border border-border hover:border-primary bg-background flex items-center justify-center overflow-hidden transition-colors"
            >
              {sourceFace
                ? <img src={`/api/input-faces/${sourceFace.face_id}/thumbnail`} alt="" className="w-full h-full object-cover" />
                : <UserCircle2 className="size-6 text-muted-foreground" />}
            </button>
          </div>

          <span className="text-muted-foreground">→</span>

          {/* Target */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-muted-foreground">Target</span>
            <button
              onClick={(e) => { e.stopPropagation(); setShowTargetDialog(true) }}
              className="size-16 rounded border border-border hover:border-primary bg-background flex items-center justify-center overflow-hidden transition-colors"
            >
              {pair.targetFaceId
                ? <img src={`/api/target-faces/${pair.targetFaceId}/thumbnail`} alt="" className="w-full h-full object-cover" />
                : <UserCircle2 className="size-6 text-muted-foreground" />}
            </button>
          </div>
        </div>

        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); onRemove() }} className="h-6 text-xs text-muted-foreground hover:text-destructive self-end gap-1">
          <Trash2 data-icon="inline-start" />Remove
        </Button>
      </div>

      {showTargetDialog && (
        <TargetFaceDialog onSelect={handleSelectTarget} onClose={() => setShowTargetDialog(false)} />
      )}
      {showSourceDialog && (
        <SourceFaceDialog onSelect={handleSelectSource} onClose={() => setShowSourceDialog(false)} />
      )}
    </>
  )
}
