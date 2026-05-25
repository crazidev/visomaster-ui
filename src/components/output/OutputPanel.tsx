import { useState } from 'react'
import { FolderOpen, Circle, Image, ExternalLink, Copy, ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { useAppStore } from '@/store/appStore'
import { api } from '@/api/client'
import { useEvents } from '@/hooks/useEvents'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export function OutputPanel() {
  const { playback, gpuMemory, control, setControl, externalPreview } = useAppStore()
  const { send } = useEvents()

  const [outputFolder, setOutputFolder] = useState((control.OutputMediaFolder as string) ?? '')
  const [recordTimer, setRecordTimer] = useState(0)
  const [timerInterval, setTimerInterval] = useState<ReturnType<typeof setInterval> | null>(null)
  const [virtCamEnabled, setVirtCamEnabled] = useState(false)
  const [wsQuality, setWsQuality] = useState(75)

  const compareOn = !!control._view_face_compare
  const maskOn = !!control._view_face_mask
  const bboxOn = !!control.ShowAllDetectedFacesBBoxToggle
  const landmarksOn = !!control.ShowLandmarksEnableToggle

  const toggleOverlay = (name: string, current: boolean) => {
    const val = !current
    setControl({ [name]: val })
    send('set_control', { name, value: val })
  }

  const handleRecordStart = async () => {
    if (!outputFolder) { toast.error('Set output folder first'); return }
    try {
      await api.recordStart(outputFolder)
      const id = setInterval(() => setRecordTimer(t => t + 1), 1000)
      setTimerInterval(id)
    } catch (e) { toast.error(String(e)) }
  }

  const handleRecordStop = async () => {
    try {
      const res = await api.recordStop()
      if (timerInterval) clearInterval(timerInterval)
      setTimerInterval(null); setRecordTimer(0)
      toast.success(`Saved: ${res.output_path}`)
    } catch (e) { toast.error(String(e)) }
  }

  const toggleVirtCam = (v: boolean) => {
    setVirtCamEnabled(v)
    setControl({ SendVirtCamFramesEnableToggle: v })
    send('set_control', { name: 'SendVirtCamFramesEnableToggle', value: v })
  }

  // Always send open_preview_window — the backend decides whether to open or
  // close. This means clicking the button when the window was closed or
  // crashed always re-opens it rather than toggling based on stale local state.
  const handlePopOutPreview = () => send('open_preview_window', {})

  const vramPct = gpuMemory.total_mb > 0 ? (gpuMemory.used_mb / gpuMemory.total_mb) * 100 : 0
  const vramDetail = gpuMemory.total_mb > 0
    ? `${(gpuMemory.used_mb / 1024).toFixed(1)} / ${(gpuMemory.total_mb / 1024).toFixed(0)} GB`
    : '—'
  const fmtTimer = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const setCtrl = (name: string, value: unknown) => {
    setControl({ [name]: value })
    send('set_control', { name, value })
  }

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Header bar — overlay toggles + pop-out button */}
      <div className="shrink-0 flex items-center gap-1 px-2 py-1.5 border-b">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex-1">Output</span>
        {/* Overlay toggles */}
        {[
          { label: '👁', title: 'Face Compare', key: '_view_face_compare', active: compareOn },
          { label: '🎭', title: 'Face Mask', key: '_view_face_mask', active: maskOn },
          { label: '⬜', title: 'Bounding Boxes', key: 'ShowAllDetectedFacesBBoxToggle', active: bboxOn },
          { label: '·', title: 'Landmarks', key: 'ShowLandmarksEnableToggle', active: landmarksOn },
        ].map(({ label, title, key, active }) => (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <button
                onClick={() => toggleOverlay(key, active)}
                className={cn(
                  'size-6 text-sm rounded transition-colors',
                  active ? 'bg-primary/20 text-primary ring-1 ring-primary/40' : 'text-muted-foreground hover:text-foreground hover:bg-accent',
                )}
              >
                {label}
              </button>
            </TooltipTrigger>
            <TooltipContent>{title}</TooltipContent>
          </Tooltip>
        ))}
        {/* Pop-out preview window */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={externalPreview ? 'default' : 'ghost'}
              size="icon"
              className="size-6"
              onClick={handlePopOutPreview}
            >
              <ExternalLink className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {externalPreview ? 'Close preview window' : 'Open external preview window'}
          </TooltipContent>        </Tooltip>
      </div>

      <ScrollArea className="flex-1">
        {/* Record */}
        <Section title="Record to File">
          <div className="flex items-center gap-1.5 mb-2">
            <input
              value={outputFolder}
              onChange={e => setOutputFolder(e.target.value)}
              placeholder="Output folder path..."
              className="flex-1 text-xs bg-muted border border-border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <Button variant="outline" size="icon" className="size-7 shrink-0"><FolderOpen className="size-3.5" /></Button>
          </div>
          <div className="flex items-center gap-2">
            {!playback.is_recording ? (
              <Button variant="outline" size="sm" onClick={handleRecordStart} className="gap-1.5 border-destructive/50 text-destructive hover:bg-destructive/10">
                <Circle data-icon="inline-start" className="fill-current" />Start Recording
              </Button>
            ) : (
              <Button variant="destructive" size="sm" onClick={handleRecordStop} className="gap-1.5">
                <Circle data-icon="inline-start" />Stop · {fmtTimer(recordTimer)}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => api.saveFrame().catch(e => toast.error(String(e)))} className="gap-1.5">
              <Image data-icon="inline-start" />Save Frame
            </Button>
          </div>
        </Section>

        {/* Virtual Camera */}
        <Section title="Virtual Camera">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Backend</span>
              <Select value={(control.VirtCamBackendSelection as string) ?? 'obs'} onValueChange={v => setCtrl('VirtCamBackendSelection', v)}>
                <SelectTrigger className="h-7 text-xs w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="obs" className="text-xs">OBS</SelectItem>
                  <SelectItem value="unitycapture" className="text-xs">Unity Capture</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Switch checked={virtCamEnabled} onCheckedChange={toggleVirtCam} className="scale-75" />
          </div>
          {virtCamEnabled && <Badge variant="secondary" className="mt-1 text-xs text-green-600 dark:text-green-400">● Active</Badge>}
        </Section>

        {/* Stream */}
        <Section title="Stream Output">
          <div className="flex items-center gap-2 mb-2">
            <code className="flex-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded truncate">
              ws://localhost:8000/ws/preview
            </code>
            <Button variant="ghost" size="icon" className="size-7 shrink-0" onClick={() => navigator.clipboard.writeText('ws://localhost:8000/ws/preview')}>
              <Copy className="size-3.5" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Quality</span>
            <Slider
              min={10} max={100} step={5} value={[wsQuality]}
              onValueChange={([v]) => { setWsQuality(v); send('preview_quality', { quality: v }) }}
              className="flex-1"
            />
            <span className="text-xs text-muted-foreground w-6 text-right">{wsQuality}</span>
          </div>
        </Section>

        {/* Stats */}
        <Section title="Stats">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Output FPS</span>
              <span className="tabular-nums">{playback.fps.toFixed(1)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-10 shrink-0">VRAM</span>
              <Progress value={vramPct} className="flex-1 h-1.5" />
              <span className="text-xs text-muted-foreground">{vramDetail}</span>
            </div>
          </div>
        </Section>

        {/* Settings */}
        <Section title="Settings">
          <div className="flex flex-col gap-2">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-muted-foreground">Threads</span>
                <span className="text-xs text-muted-foreground">{(control.nThreadsSlider as number) ?? 2}</span>
              </div>
              <Slider min={1} max={30} step={1} value={[(control.nThreadsSlider as number) ?? 2]}
                onValueChange={([v]) => setCtrl('nThreadsSlider', v)} className="w-full" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Similarity Type</span>
              <Select value={(control.SimilarityTypeSelection as string) ?? 'Opal'} onValueChange={v => setCtrl('SimilarityTypeSelection', v)}>
                <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                <SelectContent>{['Opal', 'Pearl', 'Optimal'].map(o => <SelectItem key={o} value={o} className="text-xs">{o}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Emb Merge</span>
              <Select value={(control.EmbMergeMethodSelection as string) ?? 'Mean'} onValueChange={v => setCtrl('EmbMergeMethodSelection', v)}>
                <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                <SelectContent>{['Mean', 'Median'].map(o => <SelectItem key={o} value={o} className="text-xs">{o}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        </Section>
      </ScrollArea>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="border-t">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-accent/50 transition-colors">
        {open ? <ChevronDown className="size-3 text-muted-foreground" /> : <ChevronRight className="size-3 text-muted-foreground" />}
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</span>
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  )
}
