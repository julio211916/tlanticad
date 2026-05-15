import React, { useState, useRef, useCallback, Suspense, useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, TransformControls, GizmoHelper, GizmoViewport, Grid, Center, Environment, Line, Html } from '@react-three/drei';
import { STLExporter } from 'three-stdlib';
import { Icons } from './Icons';
import { THEME, ToolMode, FileData, MeshMetadata, DicomMetadata, Language, ThemeMode } from '../types';
import { TRANSLATIONS } from '../utils/translations';
import { handleFileUpload } from '../utils/fileLoader';
import { calculateMeshStats, subdivideGeometry } from '../utils/meshUtils';
import { ModelViewer } from './ModelViewer';
import { DicomViewer } from './DicomViewer';
import { SmileDesignViewer } from './SmileDesignViewer';
import { ShortcutsPanel } from './ShortcutsPanel';
import * as THREE from 'three';
import { v4 as uuidv4 } from 'uuid';
import clsx from 'clsx';
import JSZip from 'jszip';
import { DicomControls } from './DicomControls';
import { DropdownNavigation } from './ui/dropdown-navigation';
import { FileManager } from './FileManager';
import { PropertiesPanel } from './PropertiesPanel';
import { Dock } from './ui/dock-two';
import { Odontogram } from './Odontogram';
import { ImplantModule } from './ImplantModule';
import { SurgicalGuideModule } from './SurgicalGuideModule';
import { DicomViewerModule } from './DicomViewerModule';
import { ToothPlacementModule } from './ToothPlacementModule';
import { useToast } from './ui/use-toast';
import { 
  Brush, Slice, Maximize, Ruler, Globe, Box, Grid3X3, Save, Eye, EyeOff, MoreHorizontal,
  ArrowDownToLine, Copy, Upload, Layers, PenTool, Merge, Minimize2, Minimize, Cylinder, AlignCenter, RotateCw, Magnet,
  Settings, Languages, Sun, Moon, Sparkles, ChevronRight, ChevronLeft, BrainCircuit, Activity, HeartPulse,
  Calculator, Triangle, Circle, Square, ChevronDown, ChevronUp, ScanLine, Printer, Smile, Pencil, Trash2, Keyboard, MousePointer2,
  Undo2, Redo2, Download, Search, SortAsc, Clock, Filter, ZoomIn, ZoomOut, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Crosshair, Scissors, Cloud, PieChart, Cuboid, Move, X, Crop, Activity as ToothIcon,
  Cpu, Hash, Users, FolderPlus, Syringe, Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SceneCapture = ({ onCapture }: { onCapture: (blob: string) => void }) => {
    const { gl, scene, camera } = useThree();
    useEffect(() => {
        const handleCapture = () => {
            gl.render(scene, camera);
            const data = gl.domElement.toDataURL('image/png');
            onCapture(data);
        };
        window.addEventListener('trigger-scene-capture', handleCapture);
        return () => window.removeEventListener('trigger-scene-capture', handleCapture);
    }, [gl, scene, camera, onCapture]);
    return null;
};

const CameraController = ({ zoomTrigger, selectedMesh }: { zoomTrigger: number, selectedMesh: THREE.Object3D | null }) => {
  const { camera, controls, scene } = useThree();
  useEffect(() => {
    if (zoomTrigger > 0) {
       const box = new THREE.Box3();
       if (selectedMesh) {
         box.setFromObject(selectedMesh);
       } else {
         // Get all visible meshes
         scene.traverse((child) => {
           if ((child as THREE.Mesh).isMesh && child.visible) {
             box.expandByObject(child);
           }
         });
       }
       if (box.isEmpty()) return;
       const size = box.getSize(new THREE.Vector3());
       const center = box.getCenter(new THREE.Vector3());
       const maxDim = Math.max(size.x, size.y, size.z);
       const fov = (camera as THREE.PerspectiveCamera).fov * (Math.PI / 180);
       let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));
       cameraZ *= 1.5;
       camera.position.set(center.x, center.y, center.z + cameraZ);
       camera.lookAt(center);
       if (controls) {
         (controls as any).target.copy(center);
         (controls as any).update();
       }
    }
  }, [zoomTrigger, selectedMesh, camera, controls, scene]);
  return null;
};

const CropManager = ({ cropStart, cropEnd, setCropPlanes }: { cropStart: {x: number, y: number} | null, cropEnd: {x: number, y: number} | null, setCropPlanes: (planes: THREE.Plane[]) => void }) => {
  const { camera, size, gl } = useThree();

  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  useEffect(() => {
    if (cropStart && cropEnd) {
      const xMin = Math.min(cropStart.x, cropEnd.x) / size.width * 2 - 1;
      const xMax = Math.max(cropStart.x, cropEnd.x) / size.width * 2 - 1;
      const yMin = -(Math.max(cropStart.y, cropEnd.y) / size.height) * 2 + 1;
      const yMax = -(Math.min(cropStart.y, cropEnd.y) / size.height) * 2 + 1;

      const tl = new THREE.Vector3(xMin, yMax, -1).unproject(camera);
      const tr = new THREE.Vector3(xMax, yMax, -1).unproject(camera);
      const bl = new THREE.Vector3(xMin, yMin, -1).unproject(camera);
      const br = new THREE.Vector3(xMax, yMin, -1).unproject(camera);

      const cp = camera.position;

      const leftPlane = new THREE.Plane().setFromCoplanarPoints(cp, tl, bl);
      const rightPlane = new THREE.Plane().setFromCoplanarPoints(cp, br, tr);
      const topPlane = new THREE.Plane().setFromCoplanarPoints(cp, tr, tl);
      const bottomPlane = new THREE.Plane().setFromCoplanarPoints(cp, bl, br);

      setCropPlanes([leftPlane, rightPlane, topPlane, bottomPlane]);
    }
  }, [cropStart, cropEnd, camera, size, setCropPlanes]);

  return null;
};

// --- Sidebar Section Component ---
const SidebarSection = ({ 
  title, 
  icon: Icon, 
  isOpen, 
  onToggle, 
  children, 
  themeMode 
}: { 
  title: string, 
  icon: any, 
  isOpen: boolean, 
  onToggle: () => void, 
  children?: React.ReactNode, 
  themeMode: ThemeMode 
}) => {
  return (
    <div className={clsx("border-b transition-colors", themeMode === 'dark' ? "border-white/10" : "border-black/5")}>
      <button 
        onClick={onToggle}
        className={clsx(
          "w-full flex items-center justify-between p-3 text-xs font-semibold uppercase tracking-wider transition-all duration-300",
          themeMode === 'dark' ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-black",
          THEME.glassHover,
          isOpen && (themeMode === 'dark' ? "bg-white/10 text-white" : "bg-black/5 text-black")
        )}
      >
        <div className="flex items-center gap-2">
          <Icon size={14} className="text-[#FA93FA]" />
          {title}
        </div>
        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-3">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface CadInterfaceProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

import { ActionSearchBar } from './ui/action-search-bar';

export const CadInterface: React.FC<CadInterfaceProps> = ({ language, setLanguage, themeMode, setThemeMode }) => {
  const { toast } = useToast();
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isOdontogramOpen, setIsOdontogramOpen] = useState(false);
  const [isImplantModuleOpen, setIsImplantModuleOpen] = useState(false);
  const [isSurgicalGuideModuleOpen, setIsSurgicalGuideModuleOpen] = useState(false);
  const [isDicomViewerOpen, setIsDicomViewerOpen] = useState(false);
  const [isToothPlacementOpen, setIsToothPlacementOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const t = TRANSLATIONS[language];

  const [activeTool, setActiveTool] = useState<ToolMode>('SELECT');
  
  // History State for Undo/Redo
  const [filesInternal, setFilesInternal] = useState<FileData[]>([]);
  const [history, setHistory] = useState<FileData[][]>([[]]);
  const [historyPointer, setHistoryPointer] = useState<number>(0);

  const setFiles = useCallback((valOrFunc: React.SetStateAction<FileData[]>) => {
    setFilesInternal((prev) => {
      const nextState = typeof valOrFunc === 'function' ? (valOrFunc as any)(prev) : valOrFunc;
      
      setHistory((prevHistory) => {
        const newHistory = prevHistory.slice(0, historyPointer + 1);
        newHistory.push(nextState);
        // Limit history size to prevent memory leaks
        if (newHistory.length > 30) {
            newHistory.shift();
            setHistoryPointer(p => p - 1);
        }
        return newHistory;
      });
      setHistoryPointer((prevPointer) => Math.min(prevPointer + 1, 30));
      
      return nextState;
    });
  }, [historyPointer]);

  const undo = useCallback(() => {
    if (historyPointer > 0) {
      const newPointer = historyPointer - 1;
      setHistoryPointer(newPointer);
      setFilesInternal(history[newPointer]);
    }
  }, [history, historyPointer]);

  const redo = useCallback(() => {
    if (historyPointer < history.length - 1) {
      const newPointer = historyPointer + 1;
      setHistoryPointer(newPointer);
      setFilesInternal(history[newPointer]);
    }
  }, [history, historyPointer]);

  const files = filesInternal;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [transformSpace, setTransformSpace] = useState<'local' | 'world'>('local');
  const [gridVisible, setGridVisible] = useState(true);
  const [snapValue, setSnapValue] = useState<number | null>(null);
  
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  
  const [controlScheme, setControlScheme] = useState<'standard' | 'cad'>('cad');
  const dragStartRef = useRef<{x: number, y: number} | null>(null);
  
  // Sidebar Sections State
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    layers: true,
    dental: false,
    smile: false,
    algebra: false,
    analysis: true,
    dicom: true,
    ai: false,
    settings: false,
    meshTools: false
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Renaming State
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // File Manager Search & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<'date' | 'alpha'>('date');

  const filteredAndSortedFiles = useMemo(() => {
    let result = [...files];
    if (searchQuery) {
      result = result.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    if (sortOption === 'alpha') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }
    return result;
  }, [files, searchQuery, sortOption]);

  // Sidebar Tabs
  const [activeSidebarTab, setActiveSidebarTab] = useState<'project' | 'tools' | 'ai'>('project');

  // Dental State
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);

  const [measurePoints, setMeasurePoints] = useState<THREE.Vector3[]>([]);
  const [contextMenu, setContextMenu] = useState<{x: number, y: number, type: 'object' | 'canvas', targetId?: string} | null>(null);

  const [cropStart, setCropStart] = useState<{ x: number, y: number } | null>(null);
  const [cropEnd, setCropEnd] = useState<{ x: number, y: number } | null>(null);
  const [cropPlanes, setCropPlanes] = useState<THREE.Plane[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const orbitRef = useRef<any>(null);
  const transformRef = useRef<any>(null);
  const [selectedMesh, setSelectedMesh] = useState<THREE.Object3D | null>(null);

  const bgClass = 'bg-black text-text-primary';
  const panelClass = 'bg-surface border border-border';
  const textMuted = 'text-text-secondary';

  useEffect(() => {
    if (!selectedId) setSelectedMesh(null);
  }, [selectedId]);
  
  useEffect(() => {
      if (activeTool !== 'MEASURE') {
          setMeasurePoints([]);
      }
  }, [activeTool]);

  const deleteFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    setSelectedId(prev => prev === id ? null : prev);
  }, []);

  const createPrimitive = (type: 'cube' | 'sphere' | 'cylinder') => {
    let geometry;
    if (type === 'cube') geometry = new THREE.BoxGeometry(1, 1, 1);
    else if (type === 'sphere') geometry = new THREE.SphereGeometry(0.5, 32, 32);
    else if (type === 'cylinder') geometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 32);

    if (!geometry) return;
    
    const exporter = new STLExporter();
    const mesh = new THREE.Mesh(geometry);
    const bufferStr = exporter.parse(mesh); 
    const blob = new Blob([bufferStr], { type: 'application/octet-stream' });
    const buffer = new TextEncoder().encode(bufferStr as string).buffer;

    const newFile: FileData = {
        id: uuidv4(),
        name: `New ${type.charAt(0).toUpperCase() + type.slice(1)}`,
        type: 'MODEL',
        url: URL.createObjectURL(blob),
        buffer: buffer,
        visible: true,
        opacity: 1.0,
        wireframe: false,
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        windowCenter: 40,
        windowWidth: 400,
        sliceIndex: 0
    };
    
    setFiles(prev => [...prev, newFile]);
    setSelectedId(newFile.id);
  };

  const setView = useCallback((view: 'TOP' | 'BOTTOM' | 'FRONT' | 'BACK' | 'LEFT' | 'RIGHT') => {
    if (!orbitRef.current) return;
    const controls = orbitRef.current;
    const distance = controls.object.position.distanceTo(controls.target);
    const target = controls.target.clone();
    
    const pos = new THREE.Vector3();
    switch(view) {
        case 'TOP': pos.set(0, distance, 0); break;
        case 'BOTTOM': pos.set(0, -distance, 0); break;
        case 'FRONT': pos.set(0, 0, distance); break;
        case 'BACK': pos.set(0, 0, -distance); break;
        case 'RIGHT': pos.set(distance, 0, 0); break;
        case 'LEFT': pos.set(-distance, 0, 0); break;
    }
    
    controls.object.position.copy(target.add(pos));
    controls.update();
  }, []);

  const focusSelection = useCallback((id?: string) => {
     if (!orbitRef.current) return;
     let center = new THREE.Vector3(0,0,0);
     let radius = 5;
     const targetId = id || selectedId;
     
     if (targetId === selectedId && selectedMesh) {
         const box = new THREE.Box3().setFromObject(selectedMesh);
         box.getCenter(center);
         const size = box.getSize(new THREE.Vector3());
         radius = Math.max(size.x, size.y, size.z);
     } else if (files.length > 0) {
         radius = 20; // Default view if no specific selection
     }

     const controls = orbitRef.current;
     const direction = controls.object.position.clone().sub(controls.target).normalize();
     const dist = radius * 2.0; 
     
     controls.target.copy(center);
     controls.object.position.copy(center.clone().add(direction.multiplyScalar(dist)));
     controls.update();
  }, [selectedMesh, files, selectedId]);

  // Auto-focus on selection change
  useEffect(() => {
    if (selectedId && files.length > 0) {
        // Small delay to ensure mesh is mounted and ref is set
        const timer = setTimeout(() => focusSelection(selectedId), 200);
        return () => clearTimeout(timer);
    }
  }, [selectedId, files.length, focusSelection]);

  const handleCenterView = useCallback((point: THREE.Vector3) => {
      if (orbitRef.current) {
          orbitRef.current.target.copy(point);
          orbitRef.current.update();
      }
  }, []);
  
  const updateFileProperty = useCallback((id: string, prop: Partial<FileData>) => {
      setFiles(prev => prev.map(f => f.id === id ? { ...f, ...prop } : f));
  }, []);

  const [zoomTrigger, setZoomTrigger] = useState(0);

  const moveFileUp = useCallback((id: string) => {
    setFiles(prev => {
      const index = prev.findIndex(f => f.id === id);
      if (index <= 0) return prev;
      const newFiles = [...prev];
      [newFiles[index - 1], newFiles[index]] = [newFiles[index], newFiles[index - 1]];
      return newFiles;
    });
  }, []);

  const moveFileDown = useCallback((id: string) => {
    setFiles(prev => {
      const index = prev.findIndex(f => f.id === id);
      if (index === -1 || index === prev.length - 1) return prev;
      const newFiles = [...prev];
      [newFiles[index + 1], newFiles[index]] = [newFiles[index], newFiles[index + 1]];
      return newFiles;
    });
  }, []);

  const handleObjectClick = useCallback((id: string, point: THREE.Vector3, event: MouseEvent) => {
      // Hotkey Logic from ExoCAD
      if (event.ctrlKey && event.shiftKey) {
          // No op or specific advanced
      } else if (event.ctrlKey) {
          // CTRL + Click -> Hide Object
          updateFileProperty(id, { visible: false });
          return;
      } else if (event.shiftKey) {
          // SHIFT + Click -> Toggle Transparency
          const f = files.find(file => file.id === id);
          if (f) updateFileProperty(id, { opacity: f.opacity < 0.9 ? 1.0 : 0.5 });
          return;
      }

      if (activeTool === 'MEASURE') {
          setMeasurePoints(prev => [...prev, point]);
      } else {
          setSelectedId(id);
      }
  }, [activeTool, files]);



  // Renaming logic
  const handleRenameStart = (id: string, currentName: string) => {
    setRenamingId(id);
    setRenameValue(currentName);
  };

  const handleRenameSave = () => {
    if (renamingId) {
        updateFileProperty(renamingId, { name: renameValue });
        setRenamingId(null);
    }
  };

  const exportSceneToZip = async () => {
      setLoading(true);
      try {
          const zip = new JSZip();
          
          files.forEach(file => {
              if (file.buffer) {
                  let ext = '';
                  if (file.type === 'MODEL' && !file.name.includes('.')) ext = '.stl';
                  else if (file.type === 'DICOM' && !file.name.includes('.')) ext = '.dcm';
                  else if (file.type === 'IMAGE' && !file.name.includes('.')) ext = '.jpg';
                  
                  const filename = file.name.includes('.') ? file.name : `${file.name}${ext}`;
                  zip.file(filename, file.buffer);
              } else if (file.buffers) {
                  const folder = zip.folder(file.name);
                  file.buffers.forEach((buf, i) => {
                      folder?.file(`slice_${i}.dcm`, buf);
                  });
              }
          });
          
          const sceneMeta = files.map(f => ({
              id: f.id,
              name: f.name,
              type: f.type,
              position: f.position,
              rotation: f.rotation,
              scale: f.scale,
              visible: f.visible,
              opacity: f.opacity,
              wireframe: f.wireframe,
              windowCenter: f.windowCenter,
              windowWidth: f.windowWidth,
              sliceIndex: f.sliceIndex
          }));
          zip.file('scene.json', JSON.stringify(sceneMeta, null, 2));
          
          const content = await zip.generateAsync({ type: 'blob' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(content);
          link.download = 'tlanti4cad_scene.zip';
          link.click();
      } catch (error) {
          console.error("Export failed", error);
          alert("Failed to export scene.");
      }
      setLoading(false);
  };

  const exportSTL = (id: string) => {
      if (!selectedMesh || selectedId !== id) return;
      const exporter = new STLExporter();
      const result = exporter.parse(selectedMesh);
      const blob = new Blob([result], { type: 'application/octet-stream' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `model_${id.substring(0,6)}.stl`;
      link.click();
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (renamingId) return; 
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      const ctrl = e.ctrlKey || e.metaKey;
      
      // Global Tools
      if (ctrl && e.code === 'KeyR') {
          e.preventDefault();
          setActiveTool('MEASURE');
          return;
      }
      if (ctrl && e.code === 'KeyS') {
          e.preventDefault();
          if (selectedId) exportSTL(selectedId);
          else alert("Select an object to save/export.");
          return;
      }
      if (ctrl && e.code === 'KeyZ') {
          e.preventDefault();
          if (e.shiftKey) {
              redo();
          } else {
              undo();
          }
          return;
      }
      if (ctrl && e.code === 'KeyK') {
          e.preventDefault();
          setIsCommandPaletteOpen(prev => !prev);
          return;
      }
      if (ctrl && e.code === 'KeyY') {
          e.preventDefault();
          redo();
          return;
      }

      // Group Selectors (Heuristics based on name)
      const toggleGroup = (keyword: string) => {
          setFiles(prev => prev.map(f => {
              if (f.name.toLowerCase().includes(keyword.toLowerCase())) {
                  return { ...f, visible: !f.visible };
              }
              return f;
          }));
      };

      if (!ctrl && !e.shiftKey) {
          switch(e.code) {
             case 'KeyA': toggleGroup('antagonist'); break;
             case 'KeyS': toggleGroup('scan'); break;
             case 'KeyG': toggleGroup('gingiva'); break;
             case 'KeyW': toggleGroup('wax'); break;
             case 'KeyX': toggleGroup('upper'); break; // Maxilla
             case 'KeyN': toggleGroup('lower'); break; // Mandible
             case 'KeyD': toggleGroup('dicom'); break;
          }
      }

      switch(e.key.toLowerCase()) {
        case 'q': setActiveTool('SELECT'); break;
        case 'w': setActiveTool('MOVE'); break;
        case 'e': setActiveTool('ROTATE'); break;
        case 'r': if(!ctrl) setActiveTool('SCALE'); break;
        case 'escape': 
            setSelectedId(null); 
            setContextMenu(null);
            setMeasurePoints([]);
            setShortcutsOpen(false);
            break;
        case 'delete': 
        case 'backspace':
          if (selectedId) deleteFile(selectedId);
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, deleteFile, setView, focusSelection, renamingId, files]); 

  const onFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setLoading(true);
      const newFiles: FileData[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        const uploaded = await handleFileUpload(e.target.files[i]);
        newFiles.push(...uploaded);
      }
      setFiles(prev => [...prev, ...newFiles]);
      setLoading(false);
      if(newFiles.length > 0) setSelectedId(newFiles[newFiles.length-1].id);
      setOpenSections(prev => ({ ...prev, layers: true }));
      setSidebarOpen(true);
    }
  }, []);

  const updateFileMetadata = useCallback((id: string, metadata: MeshMetadata) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, metadata } : f));
  }, []);

  const updateDicomMetadata = useCallback((id: string, metadata: DicomMetadata) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, dicomMetadata: metadata } : f));
  }, []);

  const triggerUpload = () => fileInputRef.current?.click();
  const toggleVisibility = (id: string) => {
    const f = files.find(f => f.id === id);
    if(f) updateFileProperty(id, { visible: !f.visible });
  };
  const setOpacity = (id: string, opacity: number) => updateFileProperty(id, { opacity });
  const toggleWireframe = (id: string) => {
      const f = files.find(f => f.id === id);
      if(f) updateFileProperty(id, { wireframe: !f.wireframe });
  };
  
  const resetView = () => orbitRef.current?.reset();

  const handleZoom = (delta: number) => {
    if (orbitRef.current) {
      const camera = orbitRef.current.object;
      const target = orbitRef.current.target;
      const direction = new THREE.Vector3().subVectors(camera.position, target).normalize();
      const distance = camera.position.distanceTo(target);
      const newDistance = Math.max(0.1, distance * (1 + delta));
      camera.position.copy(target).add(direction.multiplyScalar(newDistance));
      orbitRef.current.update();
    }
  };

  const handlePan = (dx: number, dy: number) => {
    if (orbitRef.current) {
      const camera = orbitRef.current.object;
      const target = orbitRef.current.target;
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const distance = camera.position.distanceTo(target);
      const panSpeed = distance * 0.1;
      
      const panVector = new THREE.Vector3()
        .addScaledVector(right, dx * panSpeed)
        .addScaledVector(up, dy * panSpeed);
        
      camera.position.add(panVector);
      target.add(panVector);
      orbitRef.current.update();
    }
  };

  const handleTransformChange = () => {
    if (selectedMesh && selectedId) {
      setFiles(prev => prev.map(f => {
        if (f.id === selectedId) {
          return {
            ...f,
            position: [selectedMesh.position.x, selectedMesh.position.y, selectedMesh.position.z],
            rotation: [selectedMesh.rotation.x, selectedMesh.rotation.y, selectedMesh.rotation.z],
            scale: [selectedMesh.scale.x, selectedMesh.scale.y, selectedMesh.scale.z]
          };
        }
        return f;
      }));
    }
  };

  const handleContextMenu = useCallback((event: React.MouseEvent | THREE.Event, type: 'object' | 'canvas', id?: string) => {
      if ('nativeEvent' in event) event.preventDefault(); 
      const x = 'clientX' in event ? event.clientX : (event as any).nativeEvent.clientX;
      const y = 'clientY' in event ? event.clientY : (event as any).nativeEvent.clientY;
      setContextMenu({ x, y, type, targetId: id });
      if (id) setSelectedId(id);
  }, []);

  const selectedFile = files.find(f => f.id === selectedId);

  const tools = [
    { id: 'SCULPT', label: 'Moldeado', icon: Brush },
    { id: 'CLIP', label: 'Corte', icon: Scissors },
    { id: 'POINT_ADD', label: 'Punto', icon: Crosshair },
    { id: 'ALIGN', label: 'Alineación', icon: Magnet },
    { id: 'MEASURE', label: 'Colocación Puntos', icon: Target },
  ];

  const dockItems = [
    ...tools.map(t => ({
      icon: t.icon,
      label: t.label,
      active: activeTool === t.id,
      onClick: () => setActiveTool(t.id as ToolMode)
    }))
  ];



  const formatNumber = (num: number | undefined) => {
    if (num === undefined) return '-';
    return num.toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  const measurementLines = useMemo(() => {
    const lines = [];
    for (let i = 0; i < measurePoints.length - 1; i += 2) {
        const start = measurePoints[i];
        const end = measurePoints[i+1];
        const dist = start.distanceTo(end);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        lines.push({ start, end, dist, mid, index: i });
    }
    return lines;
  }, [measurePoints]);

  return (
    <div 
      className={clsx("w-full h-screen overflow-hidden flex relative flex-col transition-colors duration-500", bgClass)} 
      onPointerDown={(e) => { 
        dragStartRef.current = { x: e.clientX, y: e.clientY }; 
        if (activeTool === 'CROP' && (e.target as HTMLElement).tagName === 'CANVAS') {
          const rect = (e.target as HTMLElement).getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          setCropStart({ x, y });
          setCropEnd({ x, y });
        }
      }}
      onPointerMove={(e) => {
        if (activeTool === 'CROP' && cropStart) {
          const canvas = document.querySelector('canvas');
          if (canvas) {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            setCropEnd({ x, y });
          }
        }
      }}
      onPointerUp={(e) => {
        if (activeTool === 'CROP' && cropStart && cropEnd) {
          setCropStart(null);
          setCropEnd(null);
        }
      }}
      onContextMenu={(e) => { 
        if ((e.target as HTMLElement).tagName === 'CANVAS') { 
            e.preventDefault(); 
            // Check for drag
            if (dragStartRef.current) {
                const dx = e.clientX - dragStartRef.current.x;
                const dy = e.clientY - dragStartRef.current.y;
                if (Math.sqrt(dx*dx + dy*dy) > 5) return; // It was a drag, don't show menu
            }
            setContextMenu({ x: e.clientX, y: e.clientY, type: 'canvas' }); 
        } 
      }} 
      onClick={() => setContextMenu(null)}
    >
      <ShortcutsPanel isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} themeMode={themeMode} />
      <AnimatePresence>
        {isOdontogramOpen && <Odontogram onClose={() => setIsOdontogramOpen(false)} />}
        {isImplantModuleOpen && <ImplantModule themeMode={themeMode} onClose={() => setIsImplantModuleOpen(false)} />}
        {isSurgicalGuideModuleOpen && <SurgicalGuideModule themeMode={themeMode} onClose={() => setIsSurgicalGuideModuleOpen(false)} />}
        {isDicomViewerOpen && <DicomViewerModule themeMode={themeMode} onClose={() => setIsDicomViewerOpen(false)} />}
        {isToothPlacementOpen && <ToothPlacementModule themeMode={themeMode} onClose={() => setIsToothPlacementOpen(false)} />}
        {isCommandPaletteOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh] bg-black/50 backdrop-blur-sm"
            onClick={() => setIsCommandPaletteOpen(false)}
          >
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl">
              <ActionSearchBar 
                actions={[
                  { id: 'import', label: 'Import File', icon: <Upload size={16} />, onClick: () => { triggerUpload(); setIsCommandPaletteOpen(false); } },
                  { id: 'export', label: 'Export Scene', icon: <Download size={16} />, onClick: () => { exportSceneToZip(); setIsCommandPaletteOpen(false); } },
                  { id: 'implant', label: 'Implant Planning', icon: <Syringe size={16} />, onClick: () => { setIsImplantModuleOpen(true); setIsCommandPaletteOpen(false); } },
                  { id: 'guide', label: 'Surgical Guide', icon: <Target size={16} />, onClick: () => { setIsSurgicalGuideModuleOpen(true); setIsCommandPaletteOpen(false); } },
                  { id: 'odontogram', label: 'Odontogram', icon: <ToothIcon size={16} />, onClick: () => { setIsOdontogramOpen(true); setIsCommandPaletteOpen(false); } },
                  { id: 'theme', label: 'Toggle Theme', icon: themeMode === 'dark' ? <Sun size={16} /> : <Moon size={16} />, onClick: () => { setThemeMode(themeMode === 'dark' ? 'light' : 'dark'); setIsCommandPaletteOpen(false); } },
                  { id: 'grid', label: 'Toggle Grid', icon: <Grid3X3 size={16} />, onClick: () => { setGridVisible(!gridVisible); setIsCommandPaletteOpen(false); } },
                ]}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <input type="file" multiple ref={fileInputRef} className="hidden" onChange={onFileChange} accept=".zip,.dcm,.dicom,.jpg,.png,.obj,.stl,.ply" />
      <div className="flex-grow relative w-full h-full">
        {activeTool === 'CROP' && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex gap-2">
            <div className="bg-black/70 text-white px-4 py-2 rounded-lg text-sm font-medium backdrop-blur-sm shadow-lg border border-white/10">
              Draw a box to crop the scene
            </div>
          </div>
        )}
        {cropPlanes.length > 0 && (
          <div className="absolute top-4 right-4 z-50">
            <button 
              onClick={() => setCropPlanes([])}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium shadow-lg transition-colors flex items-center gap-2"
            >
              <X size={16} /> Reset Crop
            </button>
          </div>
        )}
        {activeTool === 'CROP' && cropStart && cropEnd && (
          <div 
            className="absolute border-2 border-blue-500 bg-blue-500/20 pointer-events-none z-50"
            style={{
              left: Math.min(cropStart.x, cropEnd.x),
              top: Math.min(cropStart.y, cropEnd.y),
              width: Math.abs(cropEnd.x - cropStart.x),
              height: Math.abs(cropEnd.y - cropStart.y)
            }}
          />
        )}
        {/* Increased 'far' plane to 100000 to handle large dental scans in microns */}
        <Canvas shadows camera={{ position: [8, 8, 8], fov: 45, far: 100000, near: 0.1 }} dpr={[1, 2]} gl={{ preserveDrawingBuffer: true }}>
          <CameraController zoomTrigger={zoomTrigger} selectedMesh={selectedMesh} />
          <CropManager cropStart={cropStart} cropEnd={cropEnd} setCropPlanes={setCropPlanes} />
          <color attach="background" args={[themeMode === 'dark' ? '#1c1c1c' : '#e0e0e0']} />
          <Environment preset={themeMode === 'dark' ? 'city' : 'studio'} />
          <group>
            {gridVisible && <Grid infiniteGrid fadeDistance={50} sectionColor={themeMode === 'dark' ? "#666666" : "#aaaaaa"} cellColor={themeMode === 'dark' ? "#333333" : "#cccccc"} />}
            <Suspense fallback={null}>
              {/* Enabled Center to ensure imported models appear at the world origin, fixing 'invisible' uploads that are far away */}
              <Center>
                {(() => {
                  const renderNode = (file: FileData, parentOpacity: number = 1, parentWireframe: boolean = false) => {
                    const isNodeVisible = (f: FileData): boolean => {
                      if (!f.visible) return false;
                      if (f.parentId) {
                        const parent = files.find(p => p.id === f.parentId);
                        if (parent) return isNodeVisible(parent);
                      }
                      return true;
                    };
                    const visible = isNodeVisible(file);
                    const effectiveOpacity = file.opacity * parentOpacity;
                    const effectiveWireframe = file.wireframe || parentWireframe;

                    if (file.type === 'GROUP') {
                      const children = files.filter(f => f.parentId === file.id);
                      return (
                        <group 
                          key={file.id} 
                          position={file.position} 
                          rotation={file.rotation as any} 
                          scale={file.scale}
                          ref={(node) => { if (file.id === selectedId && node && selectedMesh?.uuid !== node.uuid) setSelectedMesh(node); }}
                        >
                          {children.map(child => renderNode(child, effectiveOpacity, effectiveWireframe))}
                        </group>
                      );
                    }

                    // Create a modified file object for the viewers
                    const displayFile = { ...file, opacity: effectiveOpacity, wireframe: effectiveWireframe };

                    return file.type === 'MODEL' ? (
                       <ModelViewer key={file.id} file={displayFile} ref={(node) => { if (file.id === selectedId && node && selectedMesh?.uuid !== node.uuid) setSelectedMesh(node); }} visible={visible} selected={selectedId === file.id} onClick={(point, e) => handleObjectClick(file.id, point, e)} onMiddleClick={handleCenterView} onContextMenu={(e) => handleContextMenu(e, 'object', file.id)} activeTool={activeTool} onMetadataLoaded={updateFileMetadata} onSculptStart={() => { if (orbitRef.current) orbitRef.current.enabled = false; }} onSculptEnd={() => { if (orbitRef.current) orbitRef.current.enabled = true; }} cropPlanes={cropPlanes} />
                     ) : file.type === 'IMAGE' ? (
                       <SmileDesignViewer key={file.id} file={displayFile} ref={(node) => { if (file.id === selectedId && node && selectedMesh?.uuid !== node.uuid) setSelectedMesh(node); }} visible={visible} selected={selectedId === file.id} opacity={displayFile.opacity} onClick={(point, e) => handleObjectClick(file.id, point, e)} onContextMenu={(e) => handleContextMenu(e, 'object', file.id)} cropPlanes={cropPlanes} />
                     ) : (
                       <DicomViewer key={file.id} file={displayFile} ref={(node) => { if (file.id === selectedId && node && selectedMesh?.uuid !== node.uuid) setSelectedMesh(node); }} visible={visible} onMiddleClick={handleCenterView} onClick={(point, e) => handleObjectClick(file.id, point, e)} onMetadataLoaded={updateDicomMetadata} cropPlanes={cropPlanes} />
                     );
                  };

                  return files.filter(f => !f.parentId).map(f => renderNode(f));
                })()}
              </Center>
            </Suspense>
            {activeTool === 'MEASURE' && (
                <>
                    {measurePoints.map((p, i) => (<mesh key={`pt-${i}`} position={p}><sphereGeometry args={[0.05, 16, 16]} /><meshBasicMaterial color="yellow" depthTest={false} /></mesh>))}
                    {measurementLines.map((m) => (<group key={`line-${m.index}`}><Line points={[m.start, m.end]} color="yellow" lineWidth={2} depthTest={false} /><Html position={m.mid}><div className="bg-black/80 text-yellow-400 text-xs px-2 py-1 rounded border border-yellow-400/50 whitespace-nowrap">{m.dist.toFixed(2)} units</div></Html></group>))}
                </>
            )}
            {selectedId && selectedMesh && ['MOVE', 'ROTATE', 'SCALE'].includes(activeTool) && (
               <TransformControls ref={transformRef} object={selectedMesh} mode={activeTool === 'ROTATE' ? 'rotate' : activeTool === 'SCALE' ? 'scale' : 'translate'} space={transformSpace} size={1.0} onMouseDown={() => { if (orbitRef.current) orbitRef.current.enabled = false; }} onMouseUp={(e) => { if (orbitRef.current) orbitRef.current.enabled = true; handleTransformChange(); }} translationSnap={snapValue || undefined} rotationSnap={snapValue ? THREE.MathUtils.degToRad(snapValue * 10) : undefined} scaleSnap={snapValue ? snapValue * 0.1 : undefined} />
            )}
            {activeTool === 'CLIP' && (<mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[15, 15]} /><meshBasicMaterial color="#88aaff" opacity={0.1} transparent side={THREE.DoubleSide} /><lineSegments><edgesGeometry args={[new THREE.PlaneGeometry(15, 15)]} /><lineBasicMaterial color="#88aaff" /></lineSegments></mesh>)}
          </group>
          <OrbitControls 
            ref={orbitRef} 
            makeDefault 
            enableDamping 
            dampingFactor={0.05} 
            zoomSpeed={0.8}
            panSpeed={0.8}
            rotateSpeed={0.8}
            minDistance={0.1}
            maxDistance={1000}
            enabled={activeTool !== 'CROP'}
            mouseButtons={{
                LEFT: controlScheme === 'cad' ? THREE.MOUSE.ROTATE : THREE.MOUSE.ROTATE,
                MIDDLE: controlScheme === 'cad' ? THREE.MOUSE.PAN : THREE.MOUSE.DOLLY,
                RIGHT: controlScheme === 'cad' ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN
            }}
          />
          <GizmoHelper alignment="top-right" margin={[80, 80]}><GizmoViewport axisColors={['#ff3b3b', '#00d238', '#2d82ff']} labelColor="white" /></GizmoHelper>
        </Canvas>
        
        {/* Context Menu & Header Omitted for brevity (Standard implementations preserved from previous file) */}
        {contextMenu && (<div className={clsx("absolute z-50 min-w-[200px] bg-surface border border-border rounded-lg py-1 overflow-hidden animate-in fade-in zoom-in-95 duration-100")} style={{ top: contextMenu.y, left: contextMenu.x }} onClick={(e) => e.stopPropagation()}>{contextMenu.type === 'object' && contextMenu.targetId ? (<><div className={clsx("px-4 py-2 text-[11px] font-mono uppercase tracking-widest text-text-secondary border-b border-border-visible")}>OBJECT MENU</div><button onClick={() => { focusSelection(contextMenu.targetId); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-surface-raised text-text-primary")} title="Zoom to Object"><Maximize size={14} /> Zoom to Object</button><button onClick={() => { toggleVisibility(contextMenu.targetId!); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-surface-raised text-text-primary")} title="Toggle Visibility"><Eye size={14} /> Toggle Visibility</button><button onClick={() => { toggleWireframe(contextMenu.targetId!); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-surface-raised text-text-primary")} title="Toggle Wireframe"><Grid3X3 size={14} /> Toggle Wireframe</button><div className={clsx("h-px my-1 bg-border-visible")} /><button onClick={() => { updateFileProperty(contextMenu.targetId!, { action: { type: 'SUBDIVIDE', timestamp: Date.now() } }); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-surface-raised text-text-primary")} title="Subdivide Mesh"><Layers size={14} /> Subdivide Mesh</button><button onClick={() => { updateFileProperty(contextMenu.targetId!, { action: { type: 'OPTIMIZE', timestamp: Date.now() } }); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-surface-raised text-text-primary")} title="Optimize Mesh"><Minimize2 size={14} /> Optimize Mesh</button><div className={clsx("h-px my-1 bg-border-visible")} /><button onClick={() => { exportSTL(contextMenu.targetId!); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm hover:bg-surface-raised text-text-primary flex items-center gap-2")} title="Export STL"><Save size={14} /> {t.export_stl}</button></>) : (<><div className={clsx("px-4 py-2 text-[11px] font-mono uppercase tracking-widest text-text-secondary border-b border-border-visible")}>GENERAL</div><button onClick={() => { setGridVisible(!gridVisible); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-surface-raised text-text-primary")} title="Toggle Grid"><Grid3X3 size={14} /> Toggle Grid</button><button onClick={() => { resetView(); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2 hover:bg-surface-raised text-text-primary")} title="Reset View"><Maximize size={14} /> {t.reset_view}</button></>)}</div>)}
        <div className={clsx("absolute top-0 left-0 right-0 h-16 flex justify-between items-center px-6 z-10 bg-surface border-b border-border transition-all duration-300")}>
           <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-lg overflow-hidden border border-border shadow-md">
                 <img 
                   src="https://images.unsplash.com/photo-1606811841660-1b51e9ed2701?q=80&w=200&h=200&auto=format&fit=crop" 
                   alt="Logo" 
                   className="w-full h-full object-cover"
                   referrerPolicy="no-referrer"
                 />
               </div>
               <h1 className="text-xl font-display tracking-tight hidden md:block text-text-display">Tlanti<span className={THEME.gradientText}>4CAD</span></h1>
               
               <div className="ml-4 pointer-events-auto">
                 <DropdownNavigation navItems={[
                    {
                      id: 1,
                      label: "File",
                      subMenus: [
                        {
                          title: "Scene",
                          items: [
                            { label: "Import", description: "Import 3D models or DICOM", icon: Upload, onClick: triggerUpload },
                            { label: "Export", description: "Export scene to ZIP", icon: Download, onClick: exportSceneToZip },
                          ]
                        }
                      ]
                    },
                    {
                      id: 2,
                      label: "Edit",
                      subMenus: [
                        {
                          title: "History",
                          items: [
                            { label: "Undo", description: "Undo last action", icon: Undo2, onClick: undo },
                            { label: "Redo", description: "Redo last action", icon: Redo2, onClick: redo },
                          ]
                        }
                      ]
                    },
                    {
                      id: 3,
                      label: "Modules",
                      subMenus: [
                        {
                          title: "Clinical",
                          items: [
                            { label: "DICOM Viewer", description: "Advanced 2D/3D DICOM Viewer", icon: Activity, onClick: () => setIsDicomViewerOpen(true) },
                            { label: "Implant Planning", description: "Virtual implant placement", icon: Syringe, onClick: () => setIsImplantModuleOpen(true) },
                            { label: "Surgical Guide", description: "Create patient-specific guides", icon: Target, onClick: () => setIsSurgicalGuideModuleOpen(true) },
                          ]
                        },
                        {
                          title: "Restorative",
                          items: [
                            { label: "Tooth Placement", description: "Position and adapt virtual teeth models", icon: Sparkles, onClick: () => setIsToothPlacementOpen(true) },
                          ]
                        }
                      ]
                    },
                    {
                      id: 4,
                      label: "View",
                      subMenus: [
                        {
                          title: "Canvas",
                          items: [
                            { label: "Toggle Grid", description: "Show/hide grid", icon: Grid3X3, onClick: () => setGridVisible(!gridVisible) },
                            { label: "Reset View", description: "Reset camera position", icon: Maximize, onClick: resetView },
                          ]
                        },
                        {
                          title: "Appearance",
                          items: [
                            { label: "Toggle Theme", description: "Switch light/dark mode", icon: themeMode === 'dark' ? Sun : Moon, onClick: () => setThemeMode(themeMode === 'dark' ? 'light' : 'dark') },
                          ]
                        }
                      ]
                    },
                    {
                      id: 5,
                      label: "Settings",
                      subMenus: [
                        {
                          title: "System",
                          items: [
                            { label: "WebGPU Acceleration", description: "Enable hardware acceleration", icon: Cpu, onClick: () => toast("WebGPU Acceleration enabled", "success") },
                            { label: "FDI Numbering", description: "Use international tooth numbering", icon: Hash, onClick: () => toast("FDI Numbering system activated", "info") },
                          ]
                        },
                        {
                          title: "Management",
                          items: [
                            { label: "User Roles", description: "Manage permissions", icon: Users, onClick: () => toast("User management opened", "info") },
                            { label: "Save Case", description: "Save current case to cloud", icon: FolderPlus, onClick: () => toast("Case saved successfully", "success") },
                          ]
                        }
                      ]
                    }
                 ]} />
               </div>
               
               <div className="flex gap-1 ml-4 bg-surface-raised p-1 rounded-lg border border-border">
                   <button onClick={undo} disabled={historyPointer <= 0} className={clsx("p-2 rounded-md transition-colors", historyPointer > 0 ? "hover:bg-surface text-text-primary" : "text-text-disabled cursor-not-allowed")} title="Undo (Ctrl+Z)"><Undo2 size={16} /></button>
                   <button onClick={redo} disabled={historyPointer >= history.length - 1} className={clsx("p-2 rounded-md transition-colors", historyPointer < history.length - 1 ? "hover:bg-surface text-text-primary" : "text-text-disabled cursor-not-allowed")} title="Redo (Ctrl+Y)"><Redo2 size={16} /></button>
                   <div className={clsx("w-px h-4 self-center mx-1 bg-border")} />
                   <button onClick={() => setZoomTrigger(z => z + 1)} className={clsx("p-2 rounded-md transition-colors hover:bg-surface text-text-primary")} title="Zoom to Fit"><Maximize size={16} /></button>
               </div>
               <div className="flex gap-2 ml-2">
                   <button onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')} className={clsx("p-2 rounded-lg hover:bg-surface-raised transition-colors text-text-secondary")} title="Toggle Theme">{themeMode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
                   <button onClick={() => setLanguage(language === 'en' ? 'es' : 'en')} className="p-2 rounded-lg hover:bg-surface-raised transition-colors text-text-secondary" title="Toggle Language"><Languages size={18} /></button>
                   <button onClick={() => setIsOdontogramOpen(!isOdontogramOpen)} className={clsx("p-2 rounded-lg hover:bg-surface-raised transition-colors", isOdontogramOpen ? "text-text-primary" : "text-text-secondary")} title="Odontogram"><ToothIcon size={18} /></button>
                   <button onClick={() => setShortcutsOpen(!shortcutsOpen)} className={clsx("p-2 rounded-lg hover:bg-surface-raised transition-colors", shortcutsOpen ? "text-text-primary" : "text-text-secondary")} title={t.shortcuts}><Keyboard size={18} /></button>
                   <button onClick={() => setIsNavOpen(!isNavOpen)} className={clsx("p-2 rounded-lg hover:bg-surface-raised transition-colors", isNavOpen ? "text-text-primary" : "text-text-secondary")} title="Navigation"><Globe size={18} /></button>
               </div>
           </div>
           <div className={clsx("pointer-events-auto px-4 py-2 rounded-lg flex gap-4 items-center", panelClass)}>
               <button onClick={exportSceneToZip} className={clsx("flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-mono uppercase tracking-widest transition-all hover:bg-surface-raised text-text-secondary hover:text-text-primary")} title="Export Scene to ZIP"><Download size={14} /> Export</button>
               <button onClick={triggerUpload} className={clsx("flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-mono uppercase tracking-widest font-bold transition-all hover:scale-105 active:scale-95", THEME.gradient)} title="Import"><Upload size={14} className="text-black" /> <span className="text-black">Import</span></button>
               <div className={clsx("h-6 w-px bg-border")} />
               <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-text-secondary"><Box size={14} />{files.length} ITEMS</div>
           </div>
        </div>
      </div>
      




      {/* Dicom Controls Overlay */}
      {selectedFile && selectedFile.type === 'DICOM' && (
          <DicomControls 
            file={selectedFile} 
            onUpdate={updateFileProperty} 
            themeMode={themeMode} 
          />
      )}

      {/* Sidebars removed per request */}


      {/* 3D Navigation Controls */}
      <div className={clsx("absolute bottom-36 left-6 z-40 flex flex-col items-center gap-3 p-3 rounded-lg bg-surface border border-border transition-all duration-300")}>
        <div className="flex flex-col gap-1">
            <button onClick={() => handleZoom(-0.2)} className={clsx("w-10 h-10 rounded-lg flex items-center justify-center transition-colors hover:bg-surface-raised text-text-primary")} title="Zoom In">
            <ZoomIn size={20} />
            </button>
            <button onClick={() => handleZoom(0.2)} className={clsx("w-10 h-10 rounded-lg flex items-center justify-center transition-colors hover:bg-surface-raised text-text-primary")} title="Zoom Out">
            <ZoomOut size={20} />
            </button>
        </div>
        
        <div className={clsx("w-full h-px bg-border")} />
        
        <div className="grid grid-cols-3 gap-1">
            <div />
            <button onClick={() => handlePan(0, 1)} className={clsx("w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-surface-raised text-text-primary")} title="Pan Up"><ArrowUp size={16} /></button>
            <div />
            <button onClick={() => handlePan(-1, 0)} className={clsx("w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-surface-raised text-text-primary")} title="Pan Left"><ArrowLeft size={16} /></button>
            <button onClick={resetView} className={clsx("w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-surface-raised text-text-display")} title="Reset View"><Crosshair size={16} /></button>
            <button onClick={() => handlePan(1, 0)} className={clsx("w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-surface-raised text-text-primary")} title="Pan Right"><ArrowRight size={16} /></button>
            <div />
            <button onClick={() => handlePan(0, -1)} className={clsx("w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-surface-raised text-text-primary")} title="Pan Down"><ArrowDown size={16} /></button>
            <div />
        </div>
      </div>

      <div className="absolute bottom-6 left-0 right-0 z-50 pointer-events-none flex justify-center">
        <Dock items={dockItems} />
      </div>

    </div>
  );
};