const BASE = '/api'

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error((err as { detail?: string }).detail ?? 'Request failed')
  }
  return res.json() as Promise<T>
}

export const api = {
  get:    <T>(path: string) => req<T>('GET', path),
  post:   <T>(path: string, body?: unknown) => req<T>('POST', path, body),
  put:    <T>(path: string, body?: unknown) => req<T>('PUT', path, body),
  delete: <T>(path: string) => req<T>('DELETE', path),

  getGpuMemory: () => api.get<{ used_mb: number; total_mb: number }>('/system/gpu-memory'),
  clearMemory:  () => api.post('/system/clear-memory'),
  setProvider:  (provider: string) => api.post('/system/providers', { provider }),

  scanFolder:   (path: string, recursive = false) =>
    api.post<{ items: unknown[] }>('/target-media/scan-folder', { path, recursive }),
  addFiles:     (paths: string[]) =>
    api.post<{ items: unknown[] }>('/target-media/add-files', { paths }),
  selectMedia:  (id: string) => api.post(`/target-media/${id}/select`),
  deleteMedia:  (id: string) => api.delete(`/target-media/${id}`),

  findFaces:    () => api.post<{ found: number; faces: FaceCardRaw[] }>('/target-faces/find'),
  clearFaces:   () => api.post('/target-faces/clear'),
  selectFace:   (id: string) => api.post(`/target-faces/${id}/select`),
  deleteFace:   (id: string) => api.delete(`/target-faces/${id}`),
  assignInput:  (faceId: string, inputId: string) =>
    api.post(`/target-faces/${faceId}/assign-input/${inputId}`),
  unassignInput:(faceId: string, inputId: string) =>
    api.delete(`/target-faces/${faceId}/assign-input/${inputId}`),
  assignEmbed:  (faceId: string, embedId: string) =>
    api.post(`/target-faces/${faceId}/assign-embedding/${embedId}`),

  scanInputFolder: (path: string, recursive = false) =>
    api.post<{ items: InputFaceCardRaw[] }>('/input-faces/scan-folder', { path, recursive }),
  clearInputFaces: () => api.post('/input-faces/clear'),

  mergeEmbeddings: (name: string, ids: string[]) =>
    api.post('/embeddings/merge', { name, input_face_ids: ids }),
  deleteEmbedding: (id: string) => api.delete(`/embeddings/${id}`),

  play:         () => api.post('/playback/play'),
  stop:         () => api.post('/playback/stop'),
  seek:         (frame: number) => api.post('/playback/seek', { frame }),
  step:         (n: number) => api.post('/playback/step', { n }),
  enableLoop:   () => api.post('/playback/loop/enable'),
  disableLoop:  () => api.post('/playback/loop/disable'),
  recordStart:  (folder?: string) => api.post('/playback/record/start', { output_folder: folder }),
  recordStop:   () => api.post<{ output_path: string }>('/playback/record/stop'),
  saveFrame:    () => api.post('/playback/save-frame'),
  addMarker:    () => api.post('/playback/markers'),
  deleteMarker: (frame: number) => api.delete(`/playback/markers/${frame}`),

  getWebcams:   () => api.get<{ webcams: WebcamRaw[] }>('/sources/webcams'),
  selectWebcam: (index: number) => api.post(`/sources/webcams/${index}/select`),
  startWebrtc:  () => api.post<WebRTCUrls>('/sources/webrtc/start'),
  stopWebrtc:   () => api.post('/sources/webrtc/stop'),
  setTransform: (rotation: number, flip_h: boolean, flip_v: boolean) =>
    api.put('/sources/transform', { rotation, flip_h, flip_v }),

  getState:     () => api.get<StateRaw>('/state'),
  patchControl: (updates: Record<string, unknown>) =>
    api.put('/state/control', { updates }),
  patchParams:  (faceId: string, updates: Record<string, unknown>) =>
    api.put(`/state/parameters/${faceId}`, { updates }),
  copyParams:   (faceId: string) => api.post(`/state/copy/${faceId}`),
  pasteParams:  (faceId: string) => api.post(`/state/paste/${faceId}`),
  resetParams:  (faceId: string) => api.post(`/state/reset/${faceId}`),

  saveWorkspace: (filename: string) => api.post('/workspace/save', { filename }),
  loadWorkspace: (filename: string) => api.post('/workspace/load', { filename }),
  resetWorkspace:() => api.post('/workspace/reset'),
}

// Raw API types
export interface FaceCardRaw { face_id: string; thumbnail_url: string; assigned_input_face_ids: string[]; assigned_embedding_ids: string[] }
export interface InputFaceCardRaw { face_id: string; media_path: string; thumbnail_url: string }
export interface WebcamRaw { index: number; label: string }
export interface WebRTCUrls { http_url: string; https_url: string; ws_url: string; wss_url: string }
export interface TargetFaceRaw { face_id: string; thumbnail_url: string; assigned_input_face_ids: string[]; assigned_embedding_ids: string[] }
export interface MediaCardRaw { media_id: string; media_path: string; file_type: string }
export interface StateRaw {
  control: Record<string, unknown>
  selected_media_id: string | null
  target_faces: Record<string, TargetFaceRaw>
  input_faces: Record<string, InputFaceCardRaw>
  embeddings: Record<string, unknown>
  target_media: MediaCardRaw[]
}
