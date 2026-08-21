export interface DetectedObject {
  id: string;
  bbox: [number, number, number, number]; // [x, y, width, height]
  class: string;
  displayName: string;
  score: number;
  color: string;
  timestamp: number;
}

export type DetectionStatus =
  | 'idle'
  | 'loading_model'
  | 'model_ready'
  | 'camera_active'
  | 'paused'
  | 'permission_required'
  | 'error';

export interface PerformanceMetrics {
  fps: number;
  latencyMs: number;
  resolution: { width: number; height: number };
  detectedCount: number;
}

export type AppMode = 'camera' | 'image';

export interface CameraDevice {
  deviceId: string;
  label: string;
}
