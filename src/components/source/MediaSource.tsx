import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { FolderOpen, RefreshCw, Search, ImageIcon, Video, FolderTree } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppStore } from '@/store/appStore'
import { api } from '@/api/client'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const LS_FOLDER = 'vm_media_folder'
const LS_RECURSIVE = 'vm_media_recursive'

export function MediaSource() {
  const { mediaList, setMediaList, selectedMediaId, setSelectedMediaId, setPlayback } = useAppStore()
  const [search, setSearch] = useState('')
  const [showImages, setShowImages] = useState(true)
  const [showVideos, setShowVideos] = useState(true)
  const [folderPath, setFolderPath] = useState(() => localStorage.getItem(LS_FOLDER) ?? '')
  const [recursive, setRecursive] = useState(() => localStorage.getItem(LS_RECURSIVE) === 'true')
  const [isScanning, setIsScanning] = useState(false)
  const pathInputRef = useRef<HTMLInputElement>(null)

  // Auto-scan on first mount if a saved folder exists
  useEffect(() => {
    const saved = localStorage.getItem(LS_FOLDER)
    if (saved) scanFolder(saved, localStorage.getItem(LS_RECURSIVE) === 'true')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = mediaList.filter(m => {
    if (!showImages && m.file_type === 'image') return false
    if (!showVideos && m.file_type === 'video') return false
    return m.media_path.toLowerCase().includes(search.toLowerCase())
  })

  const scanFolder = async (path: string, rec = recursive) => {
    const trimmed = path.trim()
    if (!trimmed) return
    setIsScanning(true)
    try {
      const res = await api.scanFolder(trimmed, rec)
      setMediaList(res.items as typeof mediaList)
      setFolderPath(trimmed)
      localStorage.setItem(LS_FOLDER, trimmed)
    } catch (err) {
      toast.error(String(err))
    } finally {
      setIsScanning(false)
    }
  }

  const handleOpenFolder = () => {
    pathInputRef.current?.focus()
    pathInputRef.current?.select()
  }

  const handlePathKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') scanFolder((e.target as HTMLInputElement).value)
  }

  const handleRefresh = () => {
    if (folderPath) scanFolder(folderPath)
  }

  const handleToggleRecursive = () => {
    const next = !recursive
    setRecursive(next)
    localStorage.setItem(LS_RECURSIVE, String(next))
    if (folderPath) scanFolder(folderPath, next)
  }

  const handleSelect = async (id: string) => {
    try {
      await api.selectMedia(id)
      setSelectedMediaId(id)
      const media = mediaList.find(m => m.media_id === id)
      if (media?.file_type === 'video') {
        // Reset position and start the play loop for videos
        setPlayback({ current_frame: 0, max_frame: 0 })
        await api.play()
      }
      // Images: the server renders the frame immediately on select — no play() needed
    } catch (e) { toast.error(String(e)) }
  }

  return (
    <div className="flex flex-col">
      {/* Folder path row */}
      <div className="flex items-center gap-1 p-2 border-b">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="size-7 shrink-0"
              onClick={handleOpenFolder}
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
          onBlur={e => { if (e.target.value.trim() && e.target.value !== folderPath) scanFolder(e.target.value) }}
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
              onClick={handleRefresh}
              disabled={!folderPath || isScanning}
            >
              <RefreshCw className={cn('size-3.5', isScanning && 'animate-spin')} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Refresh folder</TooltipContent>
        </Tooltip>
      </div>

      {/* Search + filter row */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b">
        <div className="flex-1 relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground size-3" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search…"
            className="w-full pl-6 pr-2 py-1 text-xs bg-muted border border-border rounded text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showImages ? 'default' : 'outline'}
                size="icon"
                className="size-7 shrink-0"
                onClick={() => setShowImages(v => !v)}
                aria-pressed={showImages}
              >
                <ImageIcon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Toggle images</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showVideos ? 'default' : 'outline'}
                size="icon"
                className="size-7 shrink-0"
                onClick={() => setShowVideos(v => !v)}
                aria-pressed={showVideos}
              >
                <Video className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Toggle videos</TooltipContent>
          </Tooltip>
      </div>

      {/* Media grid */}
      <div className="grid grid-cols-3 gap-1.5 p-2">
        {filtered.map(m => (
          <button
            key={m.media_id}
            onClick={() => handleSelect(m.media_id)}
            className={cn(
              'relative rounded overflow-hidden border transition-all text-left',
              selectedMediaId === m.media_id
                ? 'border-primary ring-1 ring-primary/50'
                : 'border-border hover:border-muted-foreground',
            )}
          >
            <img src={`/api/target-media/${m.media_id}/thumbnail`} alt="" className="w-full aspect-video object-cover bg-muted" />
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-1 py-0.5">
              <p className="text-[10px] text-white truncate">{m.media_path.split(/[\\/]/).pop()}</p>
            </div>
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-3 py-8 text-center text-xs text-muted-foreground">
            {folderPath ? 'No media found in this folder' : 'Enter a folder path above to load media'}
          </div>
        )}
      </div>
    </div>
  )
}
