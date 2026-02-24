
export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface Detection {
  id: string;
  label: string;
  confidence: number;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax]
  timestamp: number;
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  thumbnail?: string; // Base64 thumbnail of the frame
  detections: Detection[];
  modelUsed: string;
}

export interface DetectionResult {
  detections: Detection[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  INITIALIZING = 'INITIALIZING',
  SCANNING = 'SCANNING',
  ERROR = 'ERROR'
}
