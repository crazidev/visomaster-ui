import { useEffect } from 'react'
import { useWebSocket } from 'react-use-websocket/dist/lib/use-websocket'
import { ReadyState } from 'react-use-websocket/dist/lib/constants'
import { useAppStore } from '@/store/appStore'

const WS_URL = 'ws://localhost:8000/ws/events'

export function useEvents() {
  const setPlayback = useAppStore((s) => s.setPlayback)
  const setWebrtcFps = useAppStore((s) => s.setWebrtcFps)
  const setWebrtcRunning = useAppStore((s) => s.setWebrtcRunning)
  const setWebrtcUrls = useAppStore((s) => s.setWebrtcUrls)
  const setControl = useAppStore((s) => s.setControl)
  const updateFaceParameter = useAppStore((s) => s.updateFaceParameter)
  const setGpuMemory = useAppStore((s) => s.setGpuMemory)
  const setExternalPreview = useAppStore((s) => s.setExternalPreview)

  const { lastMessage, sendMessage, readyState } = useWebSocket(WS_URL, {
    shouldReconnect: () => true,
    reconnectInterval: 2000,
  })

  useEffect(() => {
    if (!lastMessage?.data) return
    try {
      const { type, payload } = JSON.parse(lastMessage.data as string) as {
        type: string
        payload: Record<string, unknown>
      }
      switch (type) {
        case 'playback_state':
          setPlayback(payload as Parameters<typeof setPlayback>[0])
          break
        case 'frame_position': {
          // Lightweight per-frame position update — only advance forward.
          // Out-of-order worker completions can deliver older frame numbers;
          // ignoring them prevents the seeker from jumping backward.
          const incoming = payload.current_frame as number
          const current = useAppStore.getState().playback.current_frame
          if (incoming > current) {
            setPlayback({ current_frame: incoming, max_frame: payload.max_frame as number })
          }
          break
        }
        case 'fps_update':
          setWebrtcFps((payload.fps as number) ?? 0)
          break
        case 'webrtc_stopped':
          // Server killed the relay on tab switch — clear UI state
          setWebrtcRunning(false)
          setWebrtcUrls(null)
          setWebrtcFps(0)
          break
        case 'gpu_memory':
          setGpuMemory({
            used_mb: (payload.used_mb as number) ?? 0,
            total_mb: (payload.total_mb as number) ?? 0,
          })
          break
        case 'state_updated':
          if (payload.section === 'control' && payload.name) {
            setControl({ [payload.name as string]: payload.value })
          } else if (payload.section === 'parameters' && payload.face_id && payload.name) {
            updateFaceParameter(
              payload.face_id as string,
              payload.name as string,
              payload.value,
            )
          }
          break
        case 'recording_finished':
          console.log('[recording] saved to', payload.output_path)
          break
        case 'preview_window_opened':
          setExternalPreview(true)
          break
        case 'preview_window_closed':
          setExternalPreview(false)
          break
      }
    } catch { /* ignore malformed messages */ }
  }, [lastMessage, setPlayback, setWebrtcFps, setWebrtcRunning, setWebrtcUrls, setControl, updateFaceParameter, setGpuMemory, setExternalPreview])

  const send = (type: string, payload?: Record<string, unknown>) => {
    sendMessage(JSON.stringify({ type, payload: payload ?? {} }))
  }

  return { send, readyState, isConnected: readyState === ReadyState.OPEN }
}
