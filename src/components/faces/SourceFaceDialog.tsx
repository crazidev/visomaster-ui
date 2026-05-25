import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { FolderOpen, RefreshCw, Search, FolderTree } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppStore } from '@/store/appStore'
import { api } from '@/api/client'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const LS_FOLDER = 'vm_input_faces_folder'
const LS_RECURSIVE = 'vm_input_faces_recursive'

interface Props {
  onSelect: (faceId: string) => void
  onClose: () => void
}

export function SourceFaceDialog({ onSelect, onClose }: Props) {
  const { inputFaces, setInputFaces } = useAppStore()

  const [folderPath, setFolderPath] = useState(() => localStorage.getItem(LS_FOLDER) ?? '')
  const [recursive, setRecursive] = useState(() => localStorage.getItem(LS_RECURSIVE) === 'true')
  const [isScanning, setIsScanning] = useState(false)
  const [search, setSearch] = useState('')
  const pathInputRef = useRef<HTMLInputElement>(null)

  // Auto-scan on open if a saved folder exists
  useEffect(() => {
    const saved = localStorage.getItem(LS_FOLDER)
    if (saved) scanFolder(saved, localStorage.getItem(LS_RECURSIVE) === 'true')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const scanFolder = async (path: string, rec = recursive) => {
    const trimmed = path.trim()
    if (!trimmed) return
    setIsScanning(true)
    try {
      const res = await api.scanInputFolder(trimmed, rec)
      // Merge new faces into the store (avoid duplicates by face_id)
      const existing = useAppStore.getState().inputFaces
      const existingIds = new Set(existing.map(f => f.face_id))
      const merged = [...existing, ...res.items.filter(f => !existingIds.has(f.face_id))]
      setInputFaces(merged)
      setFolderPath(trimmed)
      localStorage.setItem(LS_FOLDER, trimmed)
    } catch (err) {
      toast.error(String(err))
    } finally {
      setIsScanning(false)
    }
  }

  const handlePathKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') scanFolder((e.target as HTMLInputElement).value)
  }

  const handleToggleRecursive = () => {
    const next = !recursive
    setRecursive(next)
    localStorage.setItem(LS_RECURSIVE, String(next))
    if (folderPath) scanFolder(folderPath, next)
  }

  const filtered = inputFaces.filter(f =>
    f.media_path.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Choose Source Face</DialogTitle>
        </DialogHeader>

        {/* Folder path row */}
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="size-7 shrink-0"
                onClick={() => { pathInputRef.current?.focus(); pathInputRef.current?.select() }}
              >
                <FolderOpen className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Select folder</TooltipContent>
          </Tooltip>

          <input
            ref={pathInputRef}
            value={folderPath}
            onChange={e => setFolderPath(e.target.value)}
            onKeyDown={handlePathKeyDown}
            onBlur={e => {
              if (e.target.value.trim() && e.target.value.trim() !== folderPath)
                scanFolder(e.target.value)
            }}
            placeholder="Paste or type folder path…"
            spellCheck={false}
            className="flex-1 min-w-0 px-2 py-1 text-xs bg-muted border border-border rounded text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
          />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={recursive ? 'default' : 'ghost'}
                size="icon"
                className="size-7 shrink-0"
                onClick={handleToggleRecursive}
                aria-pressed={recursive}
              >
                <FolderTree className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Recursive search {recursive ? '(on)' : '(off)'}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 shrink-0"
                onClick={() => { if (folderPath) scanFolder(folderPath) }}
                disabled={!folderPath || isScanning}
              >
                <RefreshCw className={cn('size-3.5', isScanning && 'animate-spin')} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Refresh folder</TooltipContent>
          </Tooltip>
        </div>

        {/* Search row */}
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground size-3" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by filename…"
            className="w-full pl-6 pr-2 py-1 text-xs bg-muted border border-border rounded text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        {/* Face grid */}
        <div className="min-h-40 max-h-72 overflow-y-auto">
          {isScanning ? (
            <div className="flex items-center justify-center h-40 text-xs text-muted-foreground gap-2">
              <RefreshCw className="size-3.5 animate-spin" />
              Scanning for faces…
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-xs text-muted-foreground text-center px-4">
              {folderPath
                ? 'No faces found in this folder'
                : 'Enter a folder path above to scan for source faces'}
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 p-1">
              {filtered.map(f => (
                <button
                  key={f.face_id}
                  onClick={() => onSelect(f.face_id)}
                  title={f.media_path.split(/[\\/]/).pop()}
                  className="aspect-square rounded-lg overflow-hidden border border-border hover:border-primary transition-all hover:scale-105"
                >
                  <img
                    src={`/api/input-faces/${f.face_id}/thumbnail`}
                    alt={f.media_path.split(/[\\/]/).pop()}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
