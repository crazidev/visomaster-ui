import { useState } from 'react'
import { Copy, ClipboardPaste, RotateCcw, Plus, GripVertical, X, ChevronDown, ChevronRight, Pin } from 'lucide-react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppStore } from '@/store/appStore'
import { api } from '@/api/client'
import { ParameterBlock } from './ParameterBlock'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const ALL_BLOCKS = ['Face Similarity', 'Face Mask', 'Landmarks Correction', 'Detection', 'Swapper', 'Frame Enhancer', 'Color Correction', 'Expression Restorer', 'Face Editor']

function SortableBlock({ id, onRemove }: { id: string; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const [collapsed, setCollapsed] = useState(false)
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  return (
    <div ref={setNodeRef} style={style} className="bg-muted/30 border rounded-lg overflow-hidden">
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-border/50">
        <button {...attributes} {...listeners} className="text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing p-0.5">
          <GripVertical className="size-3.5" />
        </button>
        <button onClick={() => setCollapsed(v => !v)} className="flex-1 flex items-center gap-1.5 text-left">
          {collapsed ? <ChevronRight className="size-3 text-muted-foreground" /> : <ChevronDown className="size-3 text-muted-foreground" />}
          <span className="text-xs font-medium">{id}</span>
        </button>
        <button onClick={onRemove} className="p-0.5 text-muted-foreground hover:text-destructive transition-colors">
          <X className="size-3" />
        </button>
      </div>
      {!collapsed && <div className="p-2"><ParameterBlock blockName={id} /></div>}
    </div>
  )
}

export function FaceOptionsPanel() {
  const { selectedFaceId, parameters, activeBlocks, setActiveBlocks } = useAppStore()
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [pinnedCollapsed, setPinnedCollapsed] = useState(false)
  const [clipboard, setClipboard] = useState<Record<string, unknown> | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIdx = activeBlocks.indexOf(active.id as string)
      const newIdx = activeBlocks.indexOf(over.id as string)
      setActiveBlocks(arrayMove(activeBlocks, oldIdx, newIdx))
    }
  }

  const handleCopy = async () => {
    if (!selectedFaceId) return
    try { await api.copyParams(selectedFaceId); setClipboard(parameters[selectedFaceId] ?? {}); toast.success('Parameters copied') }
    catch { /* ignore */ }
  }

  const handlePaste = async () => {
    if (!selectedFaceId || !clipboard) return
    try { await api.pasteParams(selectedFaceId); toast.success('Parameters pasted') }
    catch { /* ignore */ }
  }

  const handleReset = async () => {
    if (!selectedFaceId) return
    try { await api.resetParams(selectedFaceId); toast.success('Parameters reset') }
    catch { /* ignore */ }
  }

  if (!selectedFaceId) {
    return (
      <div className="flex flex-col h-full bg-card border-r items-center justify-center gap-3 p-6">
        <div className="text-4xl">👤</div>
        <p className="text-sm font-medium text-foreground">Click on a face to tune</p>
        <p className="text-xs text-muted-foreground text-center">
          Select a face pair in the swap panel to edit its parameters.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-card border-r">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Face Options</span>
          <Badge variant="secondary" className="text-xs">Face …{selectedFaceId.slice(-4)}</Badge>
        </div>
        <div className="flex items-center gap-0.5">
          <Tooltip><TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="size-6" onClick={handleCopy}><Copy className="size-3" /></Button>
          </TooltipTrigger><TooltipContent>Copy parameters</TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="size-6" onClick={handlePaste} disabled={!clipboard}><ClipboardPaste className="size-3" /></Button>
          </TooltipTrigger><TooltipContent>Paste parameters</TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="size-6" onClick={handleReset}><RotateCcw className="size-3" /></Button>
          </TooltipTrigger><TooltipContent>Reset to defaults</TooltipContent></Tooltip>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 flex flex-col gap-2">
          {/* Pinned: Face Restorer */}
          <div className="bg-muted/30 border rounded-lg overflow-hidden">
            <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-border/50">
              <Pin className="size-3 text-primary shrink-0" />
              <button onClick={() => setPinnedCollapsed(v => !v)} className="flex-1 flex items-center gap-1.5 text-left">
                {pinnedCollapsed ? <ChevronRight className="size-3 text-muted-foreground" /> : <ChevronDown className="size-3 text-muted-foreground" />}
                <span className="text-xs font-medium">Face Restorer</span>
              </button>
            </div>
            {!pinnedCollapsed && <div className="p-2"><ParameterBlock blockName="Face Restorer" /></div>}
          </div>

          {/* Sortable blocks */}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={activeBlocks} strategy={verticalListSortingStrategy}>
              {activeBlocks.map(name => (
                <SortableBlock key={name} id={name} onRemove={() => setActiveBlocks(activeBlocks.filter(b => b !== name))} />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      </ScrollArea>

      {/* Add block — outside ScrollArea so the upward dropdown is never clipped */}
      <div className="px-2 py-2 border-t shrink-0 relative">
        {showAddMenu && (
          <div className="absolute bottom-full mb-1 left-2 right-2 bg-popover border rounded-lg shadow-xl z-10 overflow-hidden">
            {ALL_BLOCKS.map(name => {
              const active = activeBlocks.includes(name)
              return (
                <button
                  key={name}
                  onClick={() => { if (!active) { setActiveBlocks([...activeBlocks, name]); setShowAddMenu(false) } }}
                  disabled={active}
                  className={cn(
                    'w-full text-left px-3 py-2 text-xs transition-colors',
                    active ? 'text-muted-foreground cursor-default' : 'text-foreground hover:bg-accent',
                  )}
                >
                  {active ? '✓ ' : ''}{name}
                </button>
              )
            })}
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-1.5 border-dashed text-muted-foreground"
          onClick={() => setShowAddMenu(v => !v)}
        >
          <Plus data-icon="inline-start" />Add Block
        </Button>
      </div>
    </div>
  )
}
