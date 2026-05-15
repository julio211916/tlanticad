export type ToolMode = 'SELECT' | 'MOVE' | 'ROTATE' | 'SCALE' | 'CLIP' | 'MEASURE' | 'SEGMENT' | 'SCULPT' | 'VOXELIZE' | 'POINT_CLOUD' | 'BOOLEAN_CUT' | 'CROP' | 'ALIGN' | 'POINT_ADD';
export type Language = 'en' | 'es' | 'ru' | 'it' | 'fr' | 'pt';
export type ThemeMode = 'dark' | 'light';

export interface MeshMetadata {
  vertices: number;
  triangles: number;
  volume: number;
  area: number;
}

export interface DicomMetadata {
  patientName?: string;
  studyDate?: string;
  modality?: string;
  dimensions?: string;
  seriesDescription?: string;
  sliceCount: number;
}

export interface FileData {
  id: string;
  name: string;
  type: 'DICOM' | 'MODEL' | 'IMAGE' | 'GROUP';
  parentId?: string;
  isExpanded?: boolean;
  url?: string;
  buffer?: ArrayBuffer;
  buffers?: ArrayBuffer[];
  visible: boolean;
  opacity: number;
  wireframe: boolean;
  metadata?: MeshMetadata;
  dicomMetadata?: DicomMetadata;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  
  // DICOM display state
  windowCenter: number;
  windowWidth: number;
  sliceIndex: number;

  // Advanced Mesh States
  isPointCloud?: boolean;
  isVoxelized?: boolean;
  isSegmented?: boolean;

  // Actions
  action?: { type: 'OPTIMIZE' | 'UNDO' | 'REDO' | 'SUBDIVIDE', timestamp: number };
}

export interface ViewportState {
  tools: {
    active: ToolMode;
    gridVisible: boolean;
    gizmoVisible: boolean;
  };
  files: FileData[];
  selectedId: string | null;
}

export const THEME = {
  gradient: "bg-text-display text-black",
  gradientText: "text-text-display",
  glass: "bg-surface border border-border",
  glassLight: "bg-surface border border-border",
  glassDark: "bg-surface-raised border border-border",
  glassHover: "hover:bg-surface-raised transition-colors duration-200",
  glassBorder: "border border-border",
  glassCard: "bg-surface border border-border rounded-lg",
  glassInput: "bg-transparent border-b border-border-visible focus:border-text-primary transition-colors",
};