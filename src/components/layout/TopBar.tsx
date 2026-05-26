import { BrushCleaning, Clapperboard, Monitor, MonitorOff, Moon, ScanFace, Settings2, Sun, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Separator } from '@/components/ui/separator'
import { useAppStore, type Provider } from '@/store/appStore'
import { api } from '@/api/client'
import { transport } from '@/transport'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { Switch } from '../ui/switch'

const PROVIDERS: { value: Provider; label: string }[] = [
  { value: 'CUDA', label: 'CUDA' },
  { value: 'TensorRT', label: 'TensorRT' },
  { value: 'TensorRT-Engine', label: 'TRT-Engine' },
]

type PanelKey = 'source' | 'faceswap' | 'faceoptions' | 'output'

const PANEL_TOGGLES: { key: PanelKey; label: string; icon: React.ReactNode }[] = [
  { key: 'source', label: 'Input Source', icon: <Video className="size-3.5" /> },
  { key: 'faceswap', label: 'Face Swapping', icon: <ScanFace className="size-3.5" /> },
  { key: 'faceoptions', label: 'Face Swap Options', icon: <Settings2 className="size-3.5" /> },
  { key: 'output', label: 'Output', icon: <Clapperboard className="size-3.5" /> },
]

function ResourceMeter({ label, value, detail }: { label: string; value: number; detail?: string }) {
  const color = value > 85 ? 'bg-destructive' : value > 70 ? 'bg-amber-500' : 'bg-primary'
  return (
    <div className="flex items-center gap-3">
      <span className="text-muted-foreground text-xs w-8 shrink-0">{label}</span>
      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', color)}
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground">
        {detail ?? `${Math.round(value)}%`}
      </span>
    </div>
  )
}

export function TopBar() {
  const { gpuMemory, provider, setProvider, panelVisibility, togglePanel, externalPreview, setExternalPreview, theme, toggleTheme } = useAppStore()

  const vramPct = gpuMemory.total_mb > 0 ? (gpuMemory.used_mb / gpuMemory.total_mb) * 100 : 0
  const vramDetail = gpuMemory.total_mb > 0
    ? `${(gpuMemory.used_mb / 1024).toFixed(1)}/${(gpuMemory.total_mb / 1024).toFixed(0)}GB`
    : '—'

  const handleProvider = async (p: Provider) => {
    setProvider(p)
    try {
      await api.setProvider(p)
      toast.success(`Provider switched to ${p}`)
    } catch (e) { toast.error(String(e)) }
  }

  const handleClearVram = async () => {
    try {
      await api.clearMemory()
      toast.success('VRAM cleared')
    } catch (e) { toast.error(String(e)) }
  }

  const handleToggleNativeOutput = async () => {
    const next = !externalPreview
    setExternalPreview(next)
    try {
      if (transport.togglePreviewWindow) {
        await transport.togglePreviewWindow()
      }
    } catch (e) {
      console.warn('togglePreviewWindow failed:', e)
    }
  }

  return (
    <header className="h-11 bg-card flex items-center px-4 gap-3 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="size-6 bg-primary rounded flex items-center justify-center text-xs font-bold text-primary-foreground">
          VM
        </div>
        <span className="text-sm font-semibold hidden sm:block">VisoMaster</span>
      </div>

      <Separator orientation="vertical" className="self-stretch" />

      {/* Panel visibility toggles */}
      <div className="flex items-center gap-0.5 shrink-0">
        {PANEL_TOGGLES.map(({ key, label, icon }) => (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <button
                onClick={() => togglePanel(key)}
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors',
                  panelVisibility[key]
                    ? 'bg-primary text-primary-foreground hover:bg-primary/75'
                    : 'bg-muted text-muted-foreground hover:text-foreground',
                )}
              >
                {icon}
                {/* <span className="hidden lg:block">{label}</span> */}
              </button>
            </TooltipTrigger>
            <TooltipContent>{panelVisibility[key] ? `Hide ${label}` : `Show ${label}`}</TooltipContent>
          </Tooltip>
        ))}
      </div>

      {/* <Separator orientation="vertical" className="self-stretch" /> */}

      {/* Left spacer — centers the provider tabber */}
      <div className="flex-1" />

      {/* Provider tabber — centered */}
      <div className="flex items-center gap-0.5 bg-muted rounded-md p-0.5 shrink-0">
        {PROVIDERS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => handleProvider(value)}
            className={cn(
              'px-2.5 py-1 text-xs rounded transition-colors',
              provider === value
                ? 'bg-primary text-primary-foreground font-medium'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Right spacer */}
      <div className="flex-1" />

      {/* <Separator orientation="vertical" className="self-stretch" /> */}

      <div className="flex items-center gap-4 shrink-0">
        <ResourceMeter label="VRAM" value={vramPct} detail={vramDetail} />
      </div>

      {/* Clear VRAM */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleClearVram}
            className="gap-1"
          >
            <BrushCleaning className="size-4" />
            {/* <span className="hidden md:block text-xs">Clear VRAM</span> */}
          </Button>
        </TooltipTrigger>
        <TooltipContent>Unload all models and flush GPU memory</TooltipContent>
      </Tooltip>

      {/* Theme toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="sm" onClick={toggleTheme} className="">
            {theme === 'dark'
              ? <Sun className="size-4" />
              : <Moon className="size-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}</TooltipContent>
      </Tooltip>

      {/* Native output window toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleNativeOutput}
            className={cn(
              'gap-1.5 px-2',
              externalPreview
                ? 'text-green-500 hover:text-green-400'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {externalPreview ? <Monitor className="size-4" /> : <MonitorOff className="size-4" />}
            <span className="hidden md:block text-xs">Preview</span>
            <Switch size='sm' checked={externalPreview} />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {externalPreview ? 'Close native preview window' : 'Open native preview window'}
        </TooltipContent>
      </Tooltip>
    </header>
  )
}
