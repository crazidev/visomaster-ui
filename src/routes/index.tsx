import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import { TopBar } from '@/components/layout/TopBar'
import { SourcePanel } from '@/components/source/SourcePanel'
import { FaceSwapPanel } from '@/components/faces/FaceSwapPanel'
import { FaceOptionsPanel } from '@/components/parameters/FaceOptionsPanel'
import { OutputPanel } from '@/components/output/OutputPanel'
import { useEvents } from '@/hooks/useEvents'
import { useAppStore } from '@/store/appStore'
import { useClientLogger } from '@/hooks/useClientLogger'
import { api } from '@/api/client'

export const Route = createFileRoute('/')({ component: VisoMasterApp })

function VisoMasterApp() {
  useClientLogger()
  useEvents()

  const { setPlayback, setMarkers, setTargetFaces, setInputFaces, setEmbeddings,
          setControl, setProvider, setFacePairs, setSelectedMediaId, setMediaList } = useAppStore()

  useEffect(() => {
    const load = async () => {
      try {
        const [state, playback, markers] = await Promise.all([
          api.getState(),
          api.get<Record<string, unknown>>('/playback'),
          api.get<{ markers: number[] }>('/playback/markers'),
        ])

        if (state.control) setControl(state.control)

        // Restore target/input faces and embeddings
        const targetFaceList = Object.values(state.target_faces)
        const inputFaceList  = Object.values(state.input_faces)
        if (targetFaceList.length) setTargetFaces(targetFaceList.map(tf => ({
          face_id: tf.face_id,
          thumbnail_url: `/api/target-faces/${tf.face_id}/thumbnail`,
          assigned_input_face_ids: tf.assigned_input_face_ids,
          assigned_embedding_ids: tf.assigned_embedding_ids,
        })))
        if (inputFaceList.length) setInputFaces(inputFaceList.map(f => ({
          face_id: f.face_id,
          media_path: f.media_path,
          thumbnail_url: `/api/input-faces/${f.face_id}/thumbnail`,
        })))
        if (state.embeddings) setEmbeddings(Object.values(state.embeddings) as never)

        // Reconstruct face pairs from the persisted assignment data.
        // Each TargetFace stores which input faces are assigned to it.
        // If a target has no assignments, still create a pair row so the user
        // can see it and assign a source face.
        if (targetFaceList.length) {
          const pairs = Object.values(state.target_faces).flatMap(tf =>
            tf.assigned_input_face_ids.length > 0
              ? tf.assigned_input_face_ids.map(inputId => ({
                  id: crypto.randomUUID(),
                  targetFaceId: tf.face_id,
                  sourceFaceId: inputId as string | null,
                }))
              : [{ id: crypto.randomUUID(), targetFaceId: tf.face_id, sourceFaceId: null as string | null }]
          )
          setFacePairs(pairs)
        }

        // Restore selected media
        if (state.selected_media_id) setSelectedMediaId(state.selected_media_id)

        // Restore media list from state
        if (state.target_media?.length) setMediaList(
          state.target_media.map(m => ({
            media_id: m.media_id,
            media_path: m.media_path,
            file_type: m.file_type,
            thumbnail_url: `/api/target-media/${m.media_id}/thumbnail`,
          }))
        )

        setPlayback(playback as never)
        setMarkers(markers.markers)

        const ctrl = state.control
        if (ctrl?.ProvidersPrioritySelection) setProvider(ctrl.ProvidersPrioritySelection as never)
      } catch {
        // Server not ready yet — will sync via WebSocket when it connects
      }
    }
    load()
  }, [setPlayback, setMarkers, setTargetFaces, setInputFaces, setEmbeddings,
      setControl, setProvider, setFacePairs, setSelectedMediaId, setMediaList])

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      <TopBar />
      <Group orientation="horizontal" className="flex-1 overflow-hidden">
        {/* Col 1 — Input Source (default 20%) */}
        <Panel defaultSize={20} minSize={10} id="source">
          <div className="h-full overflow-hidden">
            <SourcePanel />
          </div>
        </Panel>

        <Separator className="w-1 bg-border hover:bg-primary/50 transition-colors cursor-col-resize" />

        {/* Col 2 — Face Swapping (default 30%) */}
        <Panel defaultSize={30} minSize={15} id="faceswap">
          <div className="h-full overflow-hidden">
            <FaceSwapPanel />
          </div>
        </Panel>

        <Separator className="w-1 bg-border hover:bg-primary/50 transition-colors cursor-col-resize" />

        {/* Col 3 — Face Options (default 30%) */}
        <Panel defaultSize={30} minSize={15} id="faceoptions">
          <div className="h-full overflow-hidden">
            <FaceOptionsPanel />
          </div>
        </Panel>

        <Separator className="w-1 bg-border hover:bg-primary/50 transition-colors cursor-col-resize" />

        {/* Col 4 — Output (default 20%) */}
        <Panel defaultSize={20} minSize={10} id="output">
          <div className="h-full overflow-hidden">
            <OutputPanel />
          </div>
        </Panel>
      </Group>
    </div>
  )
}
