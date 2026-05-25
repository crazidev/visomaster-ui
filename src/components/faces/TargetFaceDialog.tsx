import { useState } from 'react'
import { UserSearch, Search } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/appStore'
import { api } from '@/api/client'
import { toast } from 'sonner'

interface Props { onSelect: (faceId: string) => void; onClose: () => void }

export function TargetFaceDialog({ onSelect, onClose }: Props) {
  const { targetFaces, setTargetFaces } = useAppStore()
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  const filtered = targetFaces.filter(f => f.face_id.toLowerCase().includes(search.toLowerCase()))

  const handleFind = async () => {
    setLoading(true)
    try {
      const res = await api.findFaces()
      if (res.found > 0) { setTargetFaces([...targetFaces, ...res.faces]); toast.success(`Found ${res.found} face(s)`) }
      else toast.info('No new faces found')
    } catch (e) { toast.error(String(e)) }
    finally { setLoading(false) }
  }

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Choose Target Face</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground size-3.5" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search faces..."
              className="w-full pl-7 pr-3 py-1.5 text-xs bg-muted border border-border rounded focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <Button size="sm" onClick={handleFind} disabled={loading} className="gap-1.5 shrink-0">
            <UserSearch data-icon="inline-start" />
            {loading ? 'Finding...' : 'Find in Frame'}
          </Button>
        </div>

        <div className="min-h-32 max-h-64 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-xs text-muted-foreground">
              No target faces yet. Click "Find in Frame" to detect faces.
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 p-1">
              {filtered.map(f => (
                <button
                  key={f.face_id}
                  onClick={() => onSelect(f.face_id)}
                  className="aspect-square rounded-lg overflow-hidden border border-border hover:border-primary transition-all hover:scale-105"
                >
                  <img src={`/api/target-faces/${f.face_id}/thumbnail`} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
