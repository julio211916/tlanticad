export type ToolMode = 'SELECT' | 'MOVE' | 'ROTATE' | 'SCALE' | 'CLIP' | 'MEASURE' | 'SEGMENT' | 'SCULPT' | 'VOXELIZE' | 'POINT_CLOUD' | 'BOOLEAN_CUT' | 'CROP';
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
  action?: { type: 'OPTIMIZE' | 'UNDO' | 'REDO', timestamp: number };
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
  gradient: "bg-gradient-to-r from-[#FA93FA] via-[#C967E8] to-[#983AD6]",
  gradientText: "bg-clip-text text-transparent bg-gradient-to-r from-[#FA93FA] via-[#C967E8] to-[#983AD6]",
  glass: "backdrop-blur-xl bg-black/40 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.37)]",
  glassLight: "backdrop-blur-xl bg-white/60 border border-black/10 shadow-[0_8px_32px_rgba(0,0,0,0.1)]",
  glassDark: "backdrop-blur-2xl bg-black/60 border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.5)]",
  glassHover: "hover:bg-white/10 transition-all duration-300",
  glassBorder: "border border-white/10",
  glassCard: "backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl shadow-xl",
  glassInput: "backdrop-blur-sm bg-black/20 border border-white/10 focus:border-[#FA93FA]/50 transition-all",
};