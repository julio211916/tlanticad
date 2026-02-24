import React, { useState, useRef, useCallback, Suspense, useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, TransformControls, GizmoHelper, GizmoViewport, Grid, Center, Environment, Line, Html } from '@react-three/drei';
import { STLExporter } from 'three-stdlib';
import { Icons } from './Icons';
import { THEME, ToolMode, FileData, MeshMetadata, DicomMetadata, Language, ThemeMode } from '../types';
import { TRANSLATIONS } from '../utils/translations';
import { handleFileUpload } from '../utils/fileLoader';
import { analyzeSceneImage, generateMeshCommand } from '../utils/gemini';
import { calculateMeshStats, subdivideGeometry } from '../utils/meshUtils';
import { ModelViewer } from './ModelViewer';
import { DicomViewer } from './DicomViewer';
import { SmileDesignViewer } from './SmileDesignViewer';
import { ToothSelector } from './ToothSelector';
import { ShortcutsPanel } from './ShortcutsPanel';
import { Dock, DockItem, DockLabel, DockIcon } from './ui/dock';
import * as THREE from 'three';
import { v4 as uuidv4 } from 'uuid';
import clsx from 'clsx';
import { DicomControls } from './DicomControls';
import { 
  Brush, Slice, Maximize, Ruler, Globe, Box, Grid3X3, Save, Eye, EyeOff, MoreHorizontal,
  ArrowDownToLine, Copy, Upload, Layers, PenTool, Merge, Minimize2, Cylinder, AlignCenter, RotateCw, Magnet,
  Settings, Languages, Sun, Moon, Sparkles, ChevronRight, ChevronLeft, BrainCircuit, Activity, HeartPulse,
  Calculator, Triangle, Circle, Square, ChevronDown, ChevronUp, ScanLine, Printer, Smile, Pencil, Trash2, Keyboard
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
  icon: React.ElementType, 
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
          "w-full flex items-center justify-between p-3 text-xs font-semibold uppercase tracking-wider transition-colors",
          themeMode === 'dark' ? "text-gray-400 hover:text-white hover:bg-white/5" : "text-gray-600 hover:text-black hover:bg-black/5",
          isOpen && (themeMode === 'dark' ? "bg-white/5 text-white" : "bg-black/5 text-black")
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

export const CadInterface: React.FC = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const t = TRANSLATIONS[language];

  const [activeTool, setActiveTool] = useState<ToolMode>('SELECT');
  const [files, setFiles] = useState<FileData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [transformSpace, setTransformSpace] = useState<'local' | 'world'>('local');
  const [gridVisible, setGridVisible] = useState(true);
  const [snapValue, setSnapValue] = useState<number | null>(null);
  
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  
  // Sidebar Sections State
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    layers: true,
    dental: false,
    smile: false,
    algebra: false,
    analysis: true,
    dicom: true,
    ai: false,
    settings: false
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Renaming State
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Dental State
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);

  const [measurePoints, setMeasurePoints] = useState<THREE.Vector3[]>([]);
  const [contextMenu, setContextMenu] = useState<{x: number, y: number, type: 'object' | 'canvas', targetId?: string} | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const orbitRef = useRef<any>(null);
  const transformRef = useRef<any>(null);
  const [selectedMesh, setSelectedMesh] = useState<THREE.Object3D | null>(null);

  const bgClass = themeMode === 'dark' ? 'bg-[#050505] text-white' : 'bg-[#f0f0f0] text-gray-900';
  const panelClass = themeMode === 'dark' ? THEME.glass : 'bg-white/80 border border-black/5 shadow-xl backdrop-blur-xl';
  const textMuted = themeMode === 'dark' ? 'text-gray-400' : 'text-gray-500';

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

  const handleAiCapture = async (imageData: string) => {
      setIsAiProcessing(true);
      const result = await analyzeSceneImage(imageData, aiPrompt);
      setAiResponse(result || "Failed to analyze.");
      setIsAiProcessing(false);
  };

  const triggerAnalysis = () => {
      window.dispatchEvent(new Event('trigger-scene-capture'));
  };

  const handleAiCommand = async () => {
      if (!aiPrompt) return;
      setIsAiProcessing(true);
      const command = await generateMeshCommand(aiPrompt);
      if (command) {
          setAiResponse(`Command recognized: ${command.operation}`);
          if (command.operation === 'SUBDIVIDE') alert("Subdivision simulated.");
      } else {
          setAiResponse("Could not interpret command.");
      }
      setIsAiProcessing(false);
  };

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
          // Undo Placeholder
          console.log("Undo triggered");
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
    { id: 'SELECT', label: 'Select (Q)', icon: Icons.Select },
    { id: 'MOVE', label: 'Move (W)', icon: Icons.Move },
    { id: 'ROTATE', label: 'Rotate (E)', icon: Icons.Rotate },
    { id: 'SCALE', label: 'Scale (R)', icon: Icons.Scale },
    { id: 'CLIP', label: 'Cut/Clip', icon: Slice },
    { id: 'SCULPT', label: 'Sculpt', icon: Brush },
    { id: 'SEGMENT', label: 'Segment', icon: Icons.Layers },
    { id: 'MEASURE', label: 'Measure (Ctrl+R)', icon: Icons.Measure },
  ];

  const expertTools = [
      { label: "Insertion Direction", icon: ArrowDownToLine },
      { label: "Copy/Mirror Tooth", icon: Copy },
      { label: "Load Custom Model", icon: Upload },
      { label: "Create Inlay Bottoms", icon: Layers },
      { label: "Free-form", icon: PenTool, highlight: true },
      { label: "Merge & Save", icon: Merge },
      { label: "Set Min Thickness", icon: Minimize2 },
      { label: "Production Blank", icon: Cylinder },
      { label: "Model Alignment", icon: AlignCenter },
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
    <div className={clsx("w-full h-screen overflow-hidden flex relative flex-col transition-colors duration-500", bgClass)} onContextMenu={(e) => { if ((e.target as HTMLElement).tagName === 'CANVAS') { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, type: 'canvas' }); } }} onClick={() => setContextMenu(null)}>
      <ShortcutsPanel isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} themeMode={themeMode} />
      <input type="file" multiple ref={fileInputRef} className="hidden" onChange={onFileChange} accept=".zip,.dcm,.dicom,.jpg,.png,.obj,.stl,.ply" />
      <div className="flex-grow relative w-full h-full">
        {/* Increased 'far' plane to 100000 to handle large dental scans in microns */}
        <Canvas shadows camera={{ position: [8, 8, 8], fov: 45, far: 100000, near: 0.1 }} dpr={[1, 2]} gl={{ preserveDrawingBuffer: true }}>
          <SceneCapture onCapture={handleAiCapture} />
          <color attach="background" args={[themeMode === 'dark' ? '#111' : '#f0f0f0']} />
          <Environment preset={themeMode === 'dark' ? 'city' : 'studio'} />
          <group>
            {gridVisible && <Grid infiniteGrid fadeDistance={50} sectionColor={themeMode === 'dark' ? "#C967E8" : "#999"} cellColor={themeMode === 'dark' ? "#333" : "#ddd"} />}
            <Suspense fallback={null}>
              {/* Enabled Center to ensure imported models appear at the world origin, fixing 'invisible' uploads that are far away */}
              <Center>
                {files.map(file => (
                   file.type === 'MODEL' ? (
                     <ModelViewer key={file.id} file={file} ref={(node) => { if (file.id === selectedId && node && selectedMesh?.uuid !== node.uuid) setSelectedMesh(node); }} visible={file.visible} selected={selectedId === file.id} onClick={(point, e) => handleObjectClick(file.id, point, e)} onMiddleClick={handleCenterView} onContextMenu={(e) => handleContextMenu(e, 'object', file.id)} activeTool={activeTool} onMetadataLoaded={updateFileMetadata} />
                   ) : file.type === 'IMAGE' ? (
                     <SmileDesignViewer key={file.id} file={file} ref={(node) => { if (file.id === selectedId && node && selectedMesh?.uuid !== node.uuid) setSelectedMesh(node); }} visible={file.visible} selected={selectedId === file.id} opacity={file.opacity} onClick={(point, e) => handleObjectClick(file.id, point, e)} onContextMenu={(e) => handleContextMenu(e, 'object', file.id)} />
                   ) : (
                     <DicomViewer key={file.id} file={file} ref={(node) => { if (file.id === selectedId && node && selectedMesh?.uuid !== node.uuid) setSelectedMesh(node); }} visible={file.visible} onMiddleClick={handleCenterView} onClick={(point, e) => handleObjectClick(file.id, point, e)} onMetadataLoaded={updateDicomMetadata} />
                   )
                ))}
              </Center>
            </Suspense>
            {activeTool === 'MEASURE' && (
                <>
                    {measurePoints.map((p, i) => (<mesh key={`pt-${i}`} position={p}><sphereGeometry args={[0.05, 16, 16]} /><meshBasicMaterial color="yellow" depthTest={false} /></mesh>))}
                    {measurementLines.map((m) => (<group key={`line-${m.index}`}><Line points={[m.start, m.end]} color="yellow" lineWidth={2} depthTest={false} /><Html position={m.mid}><div className="bg-black/80 text-yellow-400 text-xs px-2 py-1 rounded border border-yellow-400/50 whitespace-nowrap">{m.dist.toFixed(2)} units</div></Html></group>))}
                </>
            )}
            {selectedId && selectedMesh && ['MOVE', 'ROTATE', 'SCALE'].includes(activeTool) && (
               <TransformControls ref={transformRef} object={selectedMesh} mode={activeTool === 'ROTATE' ? 'rotate' : activeTool === 'SCALE' ? 'scale' : 'translate'} space={transformSpace} size={1.0} onMouseUp={handleTransformChange} translationSnap={snapValue || undefined} rotationSnap={snapValue ? THREE.MathUtils.degToRad(snapValue * 10) : undefined} scaleSnap={snapValue ? snapValue * 0.1 : undefined} onDraggingChanged={(e) => { if (orbitRef.current) orbitRef.current.enabled = !e.value; }} />
            )}
            {activeTool === 'CLIP' && (<mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[15, 15]} /><meshBasicMaterial color="#FA93FA" opacity={0.1} transparent side={THREE.DoubleSide} /><lineSegments><edgesGeometry args={[new THREE.PlaneGeometry(15, 15)]} /><lineBasicMaterial color="#FA93FA" /></lineSegments></mesh>)}
          </group>
          <OrbitControls ref={orbitRef} makeDefault enableDamping dampingFactor={0.05} mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }} />
          <GizmoHelper alignment="top-right" margin={[80, 80]}><GizmoViewport axisColors={['#FA93FA', '#C967E8', '#983AD6']} labelColor="white" /></GizmoHelper>
        </Canvas>
        
        {/* Context Menu & Header Omitted for brevity (Standard implementations preserved from previous file) */}
        {contextMenu && (<div className={clsx("absolute z-50 min-w-[200px] backdrop-blur-xl border rounded-xl shadow-2xl py-1 overflow-hidden animate-in fade-in zoom-in-95 duration-100", themeMode === 'dark' ? "bg-neutral-900/90 border-white/10" : "bg-white/90 border-black/10")} style={{ top: contextMenu.y, left: contextMenu.x }} onClick={(e) => e.stopPropagation()}>{contextMenu.type === 'object' && contextMenu.targetId ? (<><div className={clsx("px-4 py-2 text-xs font-bold border-b", themeMode === 'dark' ? "text-gray-400 border-white/10" : "text-gray-500 border-black/10")}>OBJECT MENU</div><button onClick={() => { focusSelection(contextMenu.targetId); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2", themeMode === 'dark' ? "hover:bg-white/10 text-white" : "hover:bg-black/5 text-black")}><Maximize size={14} /> Zoom to Object</button><button onClick={() => { toggleVisibility(contextMenu.targetId!); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2", themeMode === 'dark' ? "hover:bg-white/10 text-white" : "hover:bg-black/5 text-black")}><Eye size={14} /> Toggle Visibility</button><button onClick={() => { toggleWireframe(contextMenu.targetId!); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2", themeMode === 'dark' ? "hover:bg-white/10 text-white" : "hover:bg-black/5 text-black")}><Grid3X3 size={14} /> Toggle Wireframe</button><div className={clsx("h-px my-1", themeMode === 'dark' ? "bg-white/10" : "bg-black/10")} /><button onClick={() => { exportSTL(contextMenu.targetId!); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm hover:bg-white/10 text-[#FA93FA] flex items-center gap-2")}><Save size={14} /> {t.export_stl}</button></>) : (<><div className={clsx("px-4 py-2 text-xs font-bold border-b", themeMode === 'dark' ? "text-gray-400 border-white/10" : "text-gray-500 border-black/10")}>GENERAL</div><button onClick={() => { setGridVisible(!gridVisible); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2", themeMode === 'dark' ? "hover:bg-white/10 text-white" : "hover:bg-black/5 text-black")}><Grid3X3 size={14} /> Toggle Grid</button><button onClick={() => { resetView(); setContextMenu(null); }} className={clsx("w-full text-left px-4 py-2 text-sm flex items-center gap-2", themeMode === 'dark' ? "hover:bg-white/10 text-white" : "hover:bg-black/5 text-black")}><Maximize size={14} /> {t.reset_view}</button></>)}</div>)}
        <div className="absolute top-0 left-0 right-0 h-16 pointer-events-none flex justify-between items-center px-6 z-10">
           <div className="pointer-events-auto flex items-center gap-4"><div className={`w-10 h-10 rounded-xl ${THEME.gradient} flex items-center justify-center font-bold text-black shadow-lg shadow-purple-500/20`}>TL</div><h1 className="text-xl font-bold tracking-tight hidden md:block">Tlanti<span className={THEME.gradientText}>4CAD</span></h1><div className="flex gap-2 ml-4"><button onClick={() => setGridVisible(!gridVisible)} className={clsx("p-2 rounded-lg hover:bg-white/10 transition-colors", gridVisible ? "text-[#FA93FA]" : "text-gray-400")}><Grid3X3 size={18} /></button><button onClick={() => setShortcutsOpen(!shortcutsOpen)} className={clsx("p-2 rounded-lg hover:bg-white/10 transition-colors", shortcutsOpen ? "text-[#FA93FA]" : "text-gray-400")} title={t.shortcuts}><Keyboard size={18} /></button></div></div>
           <div className={clsx("pointer-events-auto px-4 py-2 rounded-2xl flex gap-4 items-center border", panelClass)}><button onClick={triggerUpload} className={clsx("flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all hover:scale-105 active:scale-95", THEME.gradient)}><Upload size={16} className="text-black" /> <span className="text-black font-semibold">{t.import}</span></button><div className={clsx("h-6 w-px", themeMode === 'dark' ? "bg-white/10" : "bg-black/10")} /><div className="flex items-center gap-2 text-xs text-gray-400 font-mono"><Box size={14} />{files.length} ITEMS</div></div>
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

      {/* Expert Tools at Bottom */}
      <motion.div initial={{ y: "calc(100% - 6px)" }} whileHover={{ y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className={clsx("absolute bottom-0 left-0 right-0 z-[60] h-32 backdrop-blur-xl border-t shadow-[0_-10px_40_rgba(0,0,0,0.5)] flex flex-col", themeMode === 'dark' ? "bg-[#111]/95 border-[#FA93FA]/30" : "bg-white/95 border-gray-300")}><div className="absolute top-0 w-full h-1.5 bg-gray-400/20 hover:bg-[#FA93FA] transition-colors cursor-row-resize flex items-center justify-center"><div className="w-12 h-0.5 bg-gray-400/50 rounded-full" /></div><div className="flex-1 flex items-center justify-center gap-8 px-10 overflow-x-auto pb-2 pt-4">{expertTools.map((tool, index) => (<div key={index} className="group flex flex-col items-center gap-2 cursor-pointer min-w-[80px]"><div className={clsx("w-12 h-12 rounded-full flex items-center justify-center border transition-all duration-300", tool.highlight ? "bg-[#FA93FA] border-[#FA93FA] text-black shadow-[0_0_15px_rgba(250,147,250,0.5)]" : themeMode === 'dark' ? "bg-white/5 border-white/10 text-gray-400 hover:border-[#FA93FA] hover:text-[#FA93FA]" : "bg-gray-100 border-gray-200 text-gray-500 hover:border-[#FA93FA] hover:text-[#FA93FA]")}><tool.icon size={20} /></div><span className={clsx("text-[10px] font-medium tracking-wide uppercase text-center transition-colors", tool.highlight ? "text-[#FA93FA]" : textMuted)}>{tool.label}</span></div>))}</div></motion.div>
      
      {/* Dock Tools */}
      <div className="absolute bottom-6 left-0 right-0 z-50 pointer-events-none flex justify-center"><div className="pointer-events-auto"><Dock magnification={60} distance={100} className={panelClass}>{tools.map((tool) => (<DockItem key={tool.id} onClick={() => setActiveTool(tool.id as ToolMode)} className={clsx("aspect-square rounded-2xl transition-colors cursor-pointer", activeTool === tool.id ? (themeMode === 'dark' ? "bg-white/20" : "bg-black/10") : "hover:bg-white/10")}><DockLabel>{tool.label}</DockLabel><DockIcon><tool.icon className={clsx("w-6 h-6", activeTool === tool.id ? "text-[#FA93FA]" : themeMode === 'dark' ? "text-gray-300" : "text-gray-600")} /></DockIcon></DockItem>))}<div className={clsx("w-px h-8 self-center mx-2", themeMode === 'dark' ? "bg-white/10" : "bg-black/10")} /><DockItem onClick={resetView} className="aspect-square rounded-2xl hover:bg-white/10 cursor-pointer"><DockLabel>{t.reset_view}</DockLabel><DockIcon><Maximize className={clsx("w-6 h-6", themeMode === 'dark' ? "text-white" : "text-black")} /></DockIcon></DockItem></Dock></div></div>
      
      {/* Collapsible Sidebar */}
      <div className={clsx("absolute top-20 right-4 w-80 rounded-2xl flex flex-col overflow-hidden border transition-all duration-300 max-h-[calc(100vh-160px)] z-40", panelClass, (!sidebarOpen) ? "translate-x-[340px]" : "translate-x-0")}>
         <button onClick={() => setSidebarOpen(!sidebarOpen)} className={clsx("absolute top-4 -left-8 w-8 h-8 rounded-l-lg flex items-center justify-center border-l border-t border-b", panelClass, themeMode === 'dark' ? "text-white" : "text-black")}>{sidebarOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
         
         <div className="flex-grow overflow-y-auto">
            
            {/* 1. File Manager (Previously Layers) */}
            <SidebarSection title={t.file_manager || t.layers} icon={Layers} isOpen={openSections.layers} onToggle={() => toggleSection('layers')} themeMode={themeMode}>
               <div className="space-y-1">
                 {files.length === 0 && <div className="text-center py-4 text-xs text-gray-500">No objects in scene</div>}
                 {files.map(file => (
                    <div key={file.id} onClick={() => setSelectedId(file.id)} className={clsx("p-2 rounded-lg flex flex-col cursor-pointer border border-transparent transition-all group", selectedId === file.id ? "bg-[#FA93FA]/20 border-[#FA93FA]/30" : themeMode === 'dark' ? "hover:bg-white/5" : "hover:bg-black/5")}>
                        <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-2 overflow-hidden flex-grow">
                                {file.type === 'DICOM' ? <Activity size={14} className="text-blue-400" /> : file.type === 'IMAGE' ? <Smile size={14} className="text-orange-400" /> : <Box size={14} className={selectedId === file.id ? "text-[#FA93FA]" : textMuted} />}
                                {renamingId === file.id ? (
                                    <input 
                                        type="text" 
                                        value={renameValue} 
                                        onChange={(e) => setRenameValue(e.target.value)}
                                        onBlur={handleRenameSave}
                                        onKeyDown={(e) => e.key === 'Enter' && handleRenameSave()}
                                        autoFocus
                                        className={clsx("w-full bg-transparent text-xs border-b focus:outline-none", themeMode === 'dark' ? "border-[#FA93FA] text-white" : "border-[#FA93FA] text-black")}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                ) : (
                                    <span 
                                        className={clsx("text-xs truncate w-32", themeMode === 'dark' ? "text-gray-300" : "text-gray-700")}
                                        onDoubleClick={(e) => {
                                            e.stopPropagation();
                                            handleRenameStart(file.id, file.name);
                                        }}
                                        title={file.name}
                                    >{file.name}</span>
                                )}
                            </div>
                            <div className="flex gap-1 items-center">
                                <button onClick={(e) => { e.stopPropagation(); toggleVisibility(file.id); }} className={clsx("p-1", textMuted)}>{file.visible ? <Eye size={12} /> : <EyeOff size={12} />}</button>
                                {selectedId === file.id && renamingId !== file.id && (
                                     <>
                                        <button onClick={(e) => { e.stopPropagation(); handleRenameStart(file.id, file.name); }} className={clsx("p-1 hover:text-[#FA93FA]", textMuted)} title={t.rename}>
                                            <Pencil size={12} />
                                        </button>
                                        <button onClick={(e) => { e.stopPropagation(); deleteFile(file.id); }} className={clsx("p-1 hover:text-red-500", textMuted)} title={t.delete}>
                                            <Trash2 size={12} /> 
                                        </button>
                                     </>
                                )}
                            </div>
                        </div>
                        {selectedId === file.id && (
                             <div className="mt-2 pl-2 border-l-2 border-[#FA93FA]/30 space-y-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-[9px] text-gray-500">{t.opacity}</span>
                                    <input type="range" min="0" max="1" step="0.1" value={file.opacity} onChange={(e) => setOpacity(file.id, parseFloat(e.target.value))} className="w-full h-1 bg-gray-500 rounded-lg appearance-none cursor-pointer accent-[#FA93FA]" />
                                </div>
                             </div>
                        )}
                    </div>
                 ))}
               </div>
            </SidebarSection>

            {/* 2. Dental Rx Section */}
            <SidebarSection title={t.dental_mode} icon={HeartPulse} isOpen={openSections.dental} onToggle={() => toggleSection('dental')} themeMode={themeMode}>
               <div className="space-y-4">
                  <ToothSelector selectedTeeth={selectedTeeth} onSelectionChange={setSelectedTeeth} themeMode={themeMode} />
                  <div className={clsx("p-3 rounded-xl border", themeMode === 'dark' ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                      <h4 className={clsx("text-[10px] font-bold uppercase mb-2 flex items-center gap-2", textMuted)}><BrainCircuit size={12} /> {t.implant_planning}</h4>
                      <button 
                          onClick={() => {
                              setAiPrompt(`Analyze this dental case for implant planning. Selected teeth: ${selectedTeeth.join(', ')}. Suggest optimal implant positions and angulation.`);
                              setOpenSections(prev => ({...prev, ai: true}));
                          }}
                          className={clsx("w-full py-2 rounded-lg text-xs font-bold transition-all", THEME.gradient, "text-black")}
                      >
                          Generate AI Implant Plan
                      </button>
                  </div>
               </div>
            </SidebarSection>
            
            {/* 3. Smile Design */}
            <SidebarSection title={t.smile_design} icon={Smile} isOpen={openSections.smile} onToggle={() => toggleSection('smile')} themeMode={themeMode}>
               <div className="space-y-2 text-center">
                   <p className="text-[10px] text-gray-500 mb-2">Upload a patient photo to overlay on 3D models.</p>
                   <button onClick={triggerUpload} className={clsx("w-full py-2 rounded-lg text-xs font-bold border transition-colors", themeMode === 'dark' ? "border-white/20 hover:bg-white/10" : "border-gray-300 hover:bg-gray-100")}>{t.upload_face_photo}</button>
               </div>
            </SidebarSection>

            {/* 4. Algebra & Geometry */}
            <SidebarSection title={t.algebra} icon={Calculator} isOpen={openSections.algebra} onToggle={() => toggleSection('algebra')} themeMode={themeMode}>
               <div className="space-y-3">
                  <h4 className={clsx("text-[10px] font-bold uppercase", textMuted)}>{t.primitives}</h4>
                  <div className="grid grid-cols-3 gap-2">
                     <button onClick={() => createPrimitive('cube')} className={clsx("flex flex-col items-center gap-1 p-2 rounded border transition-colors", themeMode === 'dark' ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-gray-50 border-gray-200 hover:bg-gray-100")}>
                        <Square size={16} /> <span className="text-[9px]">{t.create_cube}</span>
                     </button>
                     <button onClick={() => createPrimitive('sphere')} className={clsx("flex flex-col items-center gap-1 p-2 rounded border transition-colors", themeMode === 'dark' ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-gray-50 border-gray-200 hover:bg-gray-100")}>
                        <Circle size={16} /> <span className="text-[9px]">{t.create_sphere}</span>
                     </button>
                     <button onClick={() => createPrimitive('cylinder')} className={clsx("flex flex-col items-center gap-1 p-2 rounded border transition-colors", themeMode === 'dark' ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-gray-50 border-gray-200 hover:bg-gray-100")}>
                        <Cylinder size={16} /> <span className="text-[9px]">{t.create_cylinder}</span>
                     </button>
                  </div>
               </div>
            </SidebarSection>

            {/* 5. Mesh Analysis */}
            <SidebarSection title={t.mesh_analysis} icon={ScanLine} isOpen={openSections.analysis} onToggle={() => toggleSection('analysis')} themeMode={themeMode}>
               {selectedFile && selectedFile.type === 'MODEL' ? (
                   <div className="grid grid-cols-2 gap-2">
                      <div className={clsx("p-2 rounded border", themeMode === 'dark' ? "bg-white/5 border-white/5" : "bg-white border-gray-200")}>
                         <p className="text-[9px] text-gray-500">{t.triangles}</p>
                         <p className={clsx("text-xs font-mono", themeMode === 'dark' ? "text-white" : "text-black")}>{formatNumber(selectedFile.metadata?.triangles)}</p>
                      </div>
                      <div className={clsx("p-2 rounded border", themeMode === 'dark' ? "bg-white/5 border-white/5" : "bg-white border-gray-200")}>
                         <p className="text-[9px] text-gray-500">{t.vertices}</p>
                         <p className={clsx("text-xs font-mono", themeMode === 'dark' ? "text-white" : "text-black")}>{formatNumber(selectedFile.metadata?.vertices)}</p>
                      </div>
                      <div className={clsx("p-2 rounded border", themeMode === 'dark' ? "bg-white/5 border-white/5" : "bg-white border-gray-200")}>
                         <p className="text-[9px] text-gray-500">{t.volume}</p>
                         <p className="text-xs font-mono text-[#FA93FA]">{formatNumber(selectedFile.metadata?.volume)}</p>
                      </div>
                      <div className={clsx("p-2 rounded border", themeMode === 'dark' ? "bg-white/5 border-white/5" : "bg-white border-gray-200")}>
                         <p className="text-[9px] text-gray-500">{t.area}</p>
                         <p className="text-xs font-mono text-[#C967E8]">{formatNumber(selectedFile.metadata?.area)}</p>
                      </div>
                   </div>
               ) : (
                   <div className="text-center py-4 text-xs text-gray-500">Select a 3D Model to view analysis</div>
               )}
            </SidebarSection>

            {/* 6. DICOM Tools */}
            <SidebarSection title={t.dicom_tools} icon={Activity} isOpen={openSections.dicom} onToggle={() => toggleSection('dicom')} themeMode={themeMode}>
                {selectedFile && selectedFile.type === 'DICOM' ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-2">
                            <div className="bg-white/5 p-2 rounded text-center"><p className="text-[8px] text-gray-500">Slices</p><p className="text-xs font-mono">{selectedFile.dicomMetadata?.sliceCount || 1}</p></div>
                            <div className="bg-white/5 p-2 rounded text-center"><p className="text-[8px] text-gray-500">Modality</p><p className="text-xs font-mono">{selectedFile.dicomMetadata?.modality}</p></div>
                        </div>

                        {selectedFile.buffers && selectedFile.buffers.length > 1 && (
                            <div className="space-y-1">
                                <div className="flex justify-between text-[9px] text-gray-500 uppercase font-bold"><span>Slice Navigation</span><span className="text-[#FA93FA] font-mono">{selectedFile.sliceIndex + 1} / {selectedFile.buffers.length}</span></div>
                                <input type="range" min="0" max={selectedFile.buffers.length - 1} step="1" value={selectedFile.sliceIndex} onChange={(e) => updateFileProperty(selectedFile.id, { sliceIndex: parseInt(e.target.value) })} className="w-full h-1 bg-gray-500 rounded-lg appearance-none cursor-pointer accent-[#FA93FA]" />
                            </div>
                        )}
                        <div className="space-y-1">
                            <div className="flex justify-between text-[9px] text-gray-500 uppercase font-bold"><span>Brightness (Center)</span><span className={themeMode === 'dark' ? "text-white font-mono" : "text-black font-mono"}>{selectedFile.windowCenter}</span></div>
                            <input type="range" min="-1000" max="2000" step="1" value={selectedFile.windowCenter} onChange={(e) => updateFileProperty(selectedFile.id, { windowCenter: parseInt(e.target.value) })} className="w-full h-1 bg-gray-500 rounded-lg appearance-none cursor-pointer accent-[#FA93FA]" />
                        </div>
                        <div className="space-y-1">
                            <div className="flex justify-between text-[9px] text-gray-500 uppercase font-bold"><span>Contrast (Width)</span><span className={themeMode === 'dark' ? "text-white font-mono" : "text-black font-mono"}>{selectedFile.windowWidth}</span></div>
                            <input type="range" min="1" max="3000" step="1" value={selectedFile.windowWidth} onChange={(e) => updateFileProperty(selectedFile.id, { windowWidth: parseInt(e.target.value) })} className="w-full h-1 bg-gray-500 rounded-lg appearance-none cursor-pointer accent-[#FA93FA]" />
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-4 text-xs text-gray-500">Select a DICOM file to view tools</div>
                )}
            </SidebarSection>

            {/* 7. AI Assistant */}
            <SidebarSection title={t.ai_assistant} icon={Sparkles} isOpen={openSections.ai} onToggle={() => toggleSection('ai')} themeMode={themeMode}>
               <div className="space-y-2">
                  <textarea className={clsx("w-full h-24 p-3 rounded-xl text-xs resize-none focus:outline-none focus:ring-1 focus:ring-[#FA93FA]", themeMode === 'dark' ? "bg-black/40 border border-white/10 text-white placeholder-gray-600" : "bg-white border border-gray-200 text-black placeholder-gray-400")} placeholder={t.ai_prompt_placeholder} value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} />
                  <div className="flex gap-2">
                     <button onClick={handleAiCommand} disabled={isAiProcessing} className={clsx("flex-1 py-2 rounded-lg text-xs font-bold text-black transition-all", isAiProcessing ? "bg-gray-500" : THEME.gradient)}>{isAiProcessing ? t.processing : "Send Command"}</button>
                     <button onClick={triggerAnalysis} disabled={isAiProcessing} className={clsx("px-3 py-2 rounded-lg text-xs font-bold border transition-colors", themeMode === 'dark' ? "border-white/20 hover:bg-white/10" : "border-gray-300 hover:bg-gray-100 text-black")} title={t.analyze_scene}><Eye size={16} /></button>
                  </div>
                  {aiResponse && (<div className={clsx("p-3 rounded-lg text-xs leading-relaxed border", themeMode === 'dark' ? "bg-white/5 border-white/10 text-gray-300" : "bg-white border-gray-200 text-gray-700")}><strong className="block mb-1 text-[#FA93FA]">Gemini:</strong>{aiResponse}</div>)}
               </div>
            </SidebarSection>

            {/* 8. Settings */}
            <SidebarSection title={t.settings} icon={Settings} isOpen={openSections.settings} onToggle={() => toggleSection('settings')} themeMode={themeMode}>
               <div className="space-y-4">
                  <div className={clsx("p-3 rounded-xl border flex items-center justify-between", themeMode === 'dark' ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                     <div className="flex items-center gap-2">{themeMode === 'dark' ? <Moon size={16} className="text-[#FA93FA]" /> : <Sun size={16} className="text-orange-500" />}<span className={clsx("text-xs font-medium", themeMode === 'dark' ? "text-white" : "text-black")}>{themeMode === 'dark' ? t.dark_mode : t.light_mode}</span></div>
                     <button onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')} className={clsx("w-10 h-5 rounded-full relative transition-colors", themeMode === 'dark' ? "bg-[#FA93FA]/50" : "bg-gray-300")}><div className={clsx("absolute top-1 w-3 h-3 rounded-full bg-white transition-all shadow-sm", themeMode === 'dark' ? "left-6" : "left-1")} /></button>
                  </div>
                  <div className={clsx("p-3 rounded-xl border space-y-2", themeMode === 'dark' ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                     <div className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-2"><Languages size={14} /> {t.language}</div>
                     <div className="grid grid-cols-3 gap-2">{(['en', 'es', 'fr', 'it', 'pt', 'ru'] as Language[]).map(lang => (<button key={lang} onClick={() => setLanguage(lang)} className={clsx("py-1.5 rounded-md text-[10px] font-bold uppercase border transition-all", language === lang ? "bg-[#FA93FA] border-[#FA93FA] text-black" : themeMode === 'dark' ? "bg-black/20 border-white/10 text-gray-400 hover:text-white" : "bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200")}>{lang}</button>))}</div>
                  </div>
                  <div className={clsx("p-3 rounded-xl border", themeMode === 'dark' ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                     <div className="flex items-center justify-between mb-2"><div className="flex items-center gap-2 text-gray-500"><Magnet size={14} /><span className="text-xs font-medium">{t.snap}</span></div><span className="text-[10px] text-[#FA93FA]">{snapValue ? 'ON' : 'OFF'}</span></div>
                     <div className="flex items-center gap-2"><input type="range" min="0" max="5" step="0.5" value={snapValue || 0} onChange={(e) => setSnapValue(parseFloat(e.target.value) || null)} className="w-full h-1 bg-gray-500 rounded-lg appearance-none cursor-pointer accent-[#FA93FA]" /><span className={clsx("text-[10px] w-8 text-right font-mono", themeMode === 'dark' ? "text-white" : "text-black")}>{snapValue || 0}</span></div>
                  </div>
               </div>
            </SidebarSection>
            
         </div>
      </div>
    </div>
  );
};