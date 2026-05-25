import { useState } from 'react'
import { Plus, UserSearch, Power } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAppStore } from '@/store/appStore'
import { api } from '@/api/client'
import { useEvents } from '@/hooks/useEvents'
import { FacePairRow } from './FacePairRow'
import { EmbeddingsSection } from './EmbeddingsSection'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export function FaceSwapPanel() {
  const { facePairs, setFacePairs, playback, targetFaces, setTargetFaces, setPlayback, setSelectedFaceId } = useAppStore()
  const { send } = useEvents()
  const [loading, setLoading] = useState(false)

  const swapActive = playback.swap_enabled

  const handleToggle = async () => {
    setLoading(true)
    try {
      if (swapActive) {
        await api.post('/playback/swap/disable')
        setPlayback({ swap_enabled: false })
        send('swap_disable')
      } else {
        await api.post('/playback/swap/enable')
        setPlayback({ swap_enabled: true })
        send('swap_enable')
      }
    } catch (e) { toast.error(String(e)) }
    finally { setLoading(false) }
  }

  const handleFindFaces = async () => {
    try {
      const res = await api.findFaces()
      if (res.found > 0) {
        // Replace all existing faces and pairs with the fresh detection result
        setTargetFaces(res.faces)
        setFacePairs(res.faces.map(f => ({ id: f.face_id, sourceFaceId: null, targetFaceId: f.face_id })))
        setSelectedFaceId(null)
        toast.success(`Found ${res.found} face${res.found > 1 ? 's' : ''}`)
      } else {
        toast.info('No faces detected in current frame')
      }
    } catch (e) { toast.error(String(e)) }
  }

  return (
    <div className="flex flex-col h-full bg-card border-r">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b shrink-0">
        <button
          onClick={handleToggle}
          disabled={loading}
          title={swapActive ? 'Disable face swap' : 'Enable face swap'}
          className={cn(
            'flex items-center justify-center w-6 h-6 rounded transition-colors shrink-0',
            swapActive
              ? 'text-green-400 hover:text-green-300'
              : 'text-muted-foreground hover:text-foreground',
            loading && 'opacity-50 cursor-not-allowed',
          )}
        >
          <Power className="w-4 h-4" />
        </button>
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex-1">
          Face Swapping
        </span>
        {swapActive && (
          <Button variant="ghost" size="sm" onClick={handleFindFaces} className="gap-1.5 h-7 text-xs">
            <UserSearch data-icon="inline-start" />Find
          </Button>
        )}
      </div>

      {/* Content — only shown when swap is enabled */}
      {swapActive && (
        <ScrollArea className="flex-1">
          <div className="p-3 flex flex-col gap-3">
            {/* Face pairs */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Face Pairs</p>
                <Button
                  variant="ghost" size="sm"
                  className="h-6 text-xs gap-1 text-primary"
                  onClick={() => setFacePairs([...facePairs, { id: crypto.randomUUID(), sourceFaceId: null, targetFaceId: null }])}
                >
                  <Plus data-icon="inline-start" />Add Pair
                </Button>
              </div>
              {facePairs.length === 0 ? (
                <p className="text-center py-6 text-xs text-muted-foreground">
                  Click "Find" to detect faces, or add a pair manually
                </p>
              ) : (
                facePairs.map(pair => (
                  <FacePairRow
                    key={pair.id}
                    pair={pair}
                    onRemove={() => setFacePairs(facePairs.filter(p => p.id !== pair.id))}
                  />
                ))
              )}
            </div>

            <Separator />
            <EmbeddingsSection />
          </div>
        </ScrollArea>
      )}

      {/* Empty state when swap is off */}
      {!swapActive && (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 text-muted-foreground select-none">
          <Power className="w-8 h-8 opacity-20" />
          <p className="text-xs opacity-40">Face swap is disabled</p>
        </div>
      )}
    </div>
  )
}
