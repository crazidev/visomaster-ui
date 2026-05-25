import { Monitor, Camera, Radio } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAppStore } from '@/store/appStore'
import { useEvents } from '@/hooks/useEvents'
import { MediaSource } from './MediaSource'
import { WebcamSource } from './WebcamSource'
import { StreamingSource } from './StreamingSource'
import { SourcePreview } from './SourcePreview'

export function SourcePanel() {
  const { sourceType, setSourceType } = useAppStore()
  const { send } = useEvents()

  const handleTabChange = (next: string) => {
    const tab = next as typeof sourceType
    setSourceType(tab)
    // Tell the server which tab is active — it handles all teardown and
    // auto-start logic (stop webcam capture, kill relay server, resume video).
    send('source_tab_changed', { source: tab })
  }

  return (
    <div className="flex flex-col h-full bg-card border-r">
      {/* Preview + transform + playback controls */}
      <SourcePreview />

      {/* Source type tabs */}
      <Tabs value={sourceType} onValueChange={handleTabChange} className="flex flex-col flex-1 min-h-0">
        <TabsList className="w-full rounded-none border-b h-9 bg-card">
          <TabsTrigger value="media" className="flex-1 gap-1.5 text-xs">
            <Monitor data-icon="inline-start" />Media
          </TabsTrigger>
          <TabsTrigger value="webcam" className="flex-1 gap-1.5 text-xs">
            <Camera data-icon="inline-start" />Webcam
          </TabsTrigger>
          <TabsTrigger value="streaming" className="flex-1 gap-1.5 text-xs">
            <Radio data-icon="inline-start" />Stream
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto">
          <TabsContent value="media" className="mt-0 h-full"><MediaSource /></TabsContent>
          <TabsContent value="webcam" className="mt-0 h-full"><WebcamSource /></TabsContent>
          <TabsContent value="streaming" className="mt-0 h-full"><StreamingSource /></TabsContent>
        </div>
      </Tabs>
    </div>
  )
}

