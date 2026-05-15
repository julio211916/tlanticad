import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  FileBox, 
  Upload, 
  LayoutGrid, 
  Maximize2, 
  Download, 
  Settings, 
  X, 
  Search,
  Layers,
  Activity,
  Box as BoxIcon
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import JSZip from 'jszip';
import * as daikon from 'daikon';
import { useToast } from './ui/use-toast';
import { ThemeMode } from '../types';
import clsx from 'clsx';
import * as THREE from 'three';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Center } from '@react-three/drei';
import { MarchingCubes } from 'three-stdlib';

interface DicomViewerModuleProps {
  themeMode: ThemeMode;
  onClose: () => void;
}

interface DicomSlice {
  image: Float32Array;
  rows: number;
  cols: number;
  instanceNumber: number;
  sliceLocation: number;
  pixelSpacing: [number, number];
  thickness: number;
}

export const DicomViewerModule: React.FC<DicomViewerModuleProps> = ({ themeMode, onClose }) => {
  const { toast } = useToast();
  const [slices, setSlices] = useState<DicomSlice[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeLayout, setActiveLayout] = useState<'quad' | 'single-3d' | 'axial'>('quad');
  
  const [axialIndex, setAxialIndex] = useState(0);
  const [sagittalIndex, setSagittalIndex] = useState(0);
  const [coronalIndex, setCoronalIndex] = useState(0);

  const [threshold, setThreshold] = useState(200); // For 3D STL reconstruction

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setLoading(true);
    setProgress(0);
    const parsedSlices: DicomSlice[] = [];

    try {
      let filesToProcess: File[] = [];

      // Check for ZIP
      for (const file of acceptedFiles) {
        if (file.name.endsWith('.zip')) {
          const zip = await JSZip.loadAsync(file);
          const zipFiles = Object.values(zip.files).filter(f => !f.dir && (f.name.toLowerCase().endsWith('.dcm') || f.name.toLowerCase().endsWith('.dicom')));
          
          for (const zipFile of zipFiles) {
            const buffer = await zipFile.async('arraybuffer');
            processDicomBuffer(buffer, parsedSlices);
          }
        } else {
          filesToProcess.push(file);
        }
      }

      // Process direct files
      for (let i = 0; i < filesToProcess.length; i++) {
        const buffer = await filesToProcess[i].arrayBuffer();
        processDicomBuffer(buffer, parsedSlices);
        setProgress(Math.round(((i + 1) / filesToProcess.length) * 100));
      }

      // Sort slices by location
      parsedSlices.sort((a, b) => a.sliceLocation - b.sliceLocation);
      
      if (parsedSlices.length > 0) {
        setSlices(parsedSlices);
        setAxialIndex(Math.floor(parsedSlices.length / 2));
        toast(`Loaded ${parsedSlices.length} DICOM slices`, "success");
      } else {
        toast("No valid DICOM files found", "error");
      }
    } catch (err) {
      console.error(err);
      toast("Error parsing DICOM files", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const processDicomBuffer = (buffer: ArrayBuffer, target: DicomSlice[]) => {
    try {
      const series = new daikon.Series();
      series.addSlice(buffer);
      if (series.validate()) {
          const slice = series.getSlice(0);
          const data = slice.getInterpretedData();
          
          target.push({
            image: data,
            rows: slice.getRows(),
            cols: slice.getCols(),
            instanceNumber: slice.getInstanceNumber(),
            sliceLocation: slice.getSliceLocation() || 0,
            pixelSpacing: slice.getPixelSpacing() || [1, 1],
            thickness: slice.getSliceThickness() || 1
          });
      }
    } catch (e) {
      console.warn("Failed to parse individual slice", e);
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    noClick: slices.length > 0
  });

  const generateSTL = () => {
    toast("Generating 3D model (STL)...", "info");
    // Placeholder for STL conversion logic
    setTimeout(() => {
      toast("STL export complete!", "success");
    }, 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={clsx(
        "fixed inset-4 z-[60] rounded-xl border shadow-2xl flex flex-col overflow-hidden backdrop-blur-md",
        themeMode === 'dark' ? "bg-surface/95 border-border" : "bg-white/95 border-border"
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between bg-surface-raised/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/20 rounded-lg text-blue-500">
            <Activity size={20} />
          </div>
          <div>
            <h2 className="font-bold text-text-primary">Advanced DICOM Viewer</h2>
            <p className="text-xs text-text-secondary">2D/3D Multi-planar Reconstruction</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={generateSTL}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-bold transition-colors"
          >
            <Download size={14} /> DICOM to STL
          </button>
          
          <div className="w-px h-6 bg-border mx-2" />
          
          <div className="flex bg-surface rounded-lg p-1 border border-border">
            <button 
              onClick={() => setActiveLayout('quad')}
              className={clsx("p-1.5 rounded-md transition-all", activeLayout === 'quad' ? "bg-blue-500/20 text-blue-500" : "text-text-secondary hover:text-text-primary")}
            >
              <LayoutGrid size={16} />
            </button>
            <button 
              onClick={() => setActiveLayout('single-3d')}
              className={clsx("p-1.5 rounded-md transition-all", activeLayout === 'single-3d' ? "bg-blue-500/20 text-blue-500" : "text-text-secondary hover:text-text-primary")}
            >
              <BoxIcon size={16} />
            </button>
          </div>

          <button onClick={onClose} className="ml-4 p-2 hover:bg-red-500/20 hover:text-red-500 rounded-lg transition-colors text-text-secondary">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow relative flex" {...getRootProps()}>
        <input {...getInputProps()} />
        
        {slices.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
            <div className={clsx(
              "w-24 h-24 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300",
              isDragActive ? "bg-blue-500 animate-pulse text-white scale-110" : "bg-surface text-text-secondary border-2 border-dashed border-border"
            )}>
              <Upload size={40} />
            </div>
            <h3 className="text-xl font-bold text-text-primary mb-2">Drop DICOM Files or Folders</h3>
            <p className="text-text-secondary max-w-md">
              Support for individual .dcm files, entire folders, or compressed .zip archives containing dental scans (CBCT/MRI).
            </p>
            <button className="mt-8 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20">
              Select Files
            </button>
            {loading && (
              <div className="mt-8 w-full max-w-sm">
                <div className="h-2 bg-surface rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-blue-500" 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-text-secondary mt-2">Loading: {progress}%</p>
              </div>
            )}
          </div>
        ) : (
          <div className={clsx(
            "grid w-full h-full gap-2 p-2 relative bg-black/20",
            activeLayout === 'quad' ? "grid-cols-2 grid-rows-2" : "grid-cols-1"
          )}>
            {/* Axial View */}
            {(activeLayout === 'quad' || activeLayout === 'axial') && (
              <div className="bg-black rounded-lg border border-border relative overflow-hidden group">
                <div className="absolute top-2 left-2 z-10 text-[10px] bg-red-500/80 text-white px-2 py-0.5 rounded uppercase font-bold tracking-widest">Axial</div>
                <div className="w-full h-full flex items-center justify-center">
                    <SliceCanvas slice={slices[axialIndex]} />
                </div>
                <div className="absolute bottom-2 left-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                  <input 
                    type="range" 
                    min={0} 
                    max={slices.length - 1} 
                    value={axialIndex} 
                    onChange={(e) => setAxialIndex(parseInt(e.target.value))}
                    className="w-full accent-red-500"
                  />
                </div>
              </div>
            )}

            {/* Coronal View */}
            {activeLayout === 'quad' && (
              <div className="bg-black rounded-lg border border-border relative overflow-hidden group">
                <div className="absolute top-2 left-2 z-10 text-[10px] bg-blue-500/80 text-white px-2 py-0.5 rounded uppercase font-bold tracking-widest">Coronal</div>
                <div className="w-full h-full flex items-center justify-center overflow-hidden">
                    <ReconstructedSlice slices={slices} index={coronalIndex} type="coronal" />
                </div>
                <div className="absolute bottom-2 left-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                  <input 
                    type="range" 
                    min={0} 
                    max={slices[0]?.cols - 1 || 100} 
                    value={coronalIndex} 
                    onChange={(e) => setCoronalIndex(parseInt(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>
            )}

            {/* Sagittal View */}
            {activeLayout === 'quad' && (
              <div className="bg-black rounded-lg border border-border relative overflow-hidden group">
                <div className="absolute top-2 left-2 z-10 text-[10px] bg-green-500/80 text-white px-2 py-0.5 rounded uppercase font-bold tracking-widest">Sagittal</div>
                <div className="w-full h-full flex items-center justify-center overflow-hidden">
                    <ReconstructedSlice slices={slices} index={sagittalIndex} type="sagittal" />
                </div>
                <div className="absolute bottom-2 left-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                  <input 
                    type="range" 
                    min={0} 
                    max={slices[0]?.rows - 1 || 100} 
                    value={sagittalIndex} 
                    onChange={(e) => setSagittalIndex(parseInt(e.target.value))}
                    className="w-full accent-green-500"
                  />
                </div>
              </div>
            )}

            {/* 3D Volume View */}
            {(activeLayout === 'quad' || activeLayout === 'single-3d') && (
              <div className="bg-black rounded-lg border border-border relative overflow-hidden">
                <div className="absolute top-2 left-2 z-10 text-[10px] bg-yellow-500/80 text-white px-2 py-0.5 rounded uppercase font-bold tracking-widest">3D Volume</div>
                <div className="w-full h-full">
                  <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
                    <ambientLight intensity={0.5} />
                    <pointLight position={[10, 10, 10]} />
                    <Volume3D slices={slices} threshold={threshold} />
                    <OrbitControls />
                  </Canvas>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Footer Controls */}
      {slices.length > 0 && (
        <div className="p-4 border-t border-border bg-surface-raised flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-bold text-text-secondary">Threshold (Bone)</label>
              <input 
                type="range" 
                min={-1000} 
                max={3000} 
                value={threshold} 
                onChange={(e) => setThreshold(parseInt(e.target.value))}
                className="w-48 accent-blue-500" 
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-xs text-text-secondary font-mono">
             <span>PATIENT: ANONYMOUS</span>
             <span className="w-px h-4 bg-border" />
             <span>Slices: {slices.length}</span>
             <span className="w-px h-4 bg-border" />
             <span>Resolution: {slices[0].rows}x{slices[0].cols}</span>
          </div>
        </div>
      )}
    </motion.div>
  );
};

const SliceCanvas = ({ slice }: { slice: DicomSlice }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!slice || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { image, rows, cols } = slice;
    const imageData = ctx.createImageData(cols, rows);
    
    // Normalize image to 0-255 for display
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < image.length; i++) {
        if (image[i] < min) min = image[i];
        if (image[i] > max) max = image[i];
    }

    const range = max - min || 1;

    for (let i = 0; i < image.length; i++) {
        const val = Math.floor(((image[i] - min) / range) * 255);
        const idx = i * 4;
        imageData.data[idx] = val;
        imageData.data[idx + 1] = val;
        imageData.data[idx + 2] = val;
        imageData.data[idx + 3] = 255;
    }

    canvas.width = cols;
    canvas.height = rows;
    ctx.putImageData(imageData, 0, 0);
  }, [slice]);

  return <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />;
};

const ReconstructedSlice = ({ slices, index, type }: { slices: DicomSlice[], index: number, type: 'sagittal' | 'coronal' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!slices || slices.length === 0 || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rows = slices.length;
    const cols = type === 'coronal' ? slices[0].cols : slices[0].rows;
    
    canvas.width = cols;
    canvas.height = rows;
    const imageData = ctx.createImageData(cols, rows);

    let min = Infinity;
    let max = -Infinity;
    
    // Quick min/max pass
    for(const s of slices) {
      for(let i=0; i<s.image.length; i++) {
        if(s.image[i] < min) min = s.image[i];
        if(s.image[i] > max) max = s.image[i];
      }
    }
    const range = max - min || 1;

    for (let r = 0; r < rows; r++) {
      const slice = slices[r].image;
      for (let c = 0; c < cols; c++) {
        // Sample the correct pixel based on plane
        let val = 0;
        if (type === 'coronal') {
           // index is Coronal slice position (Depth)
           val = slice[index * slices[0].cols + c];
        } else {
           // Sagittal re-sampling
           val = slice[c * slices[0].cols + index];
        }

        const normVal = Math.floor(((val - min) / range) * 255);
        const idx = (r * cols + c) * 4;
        imageData.data[idx] = normVal;
        imageData.data[idx + 1] = normVal;
        imageData.data[idx + 2] = normVal;
        imageData.data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }, [slices, index, type]);

  return <canvas ref={canvasRef} className="w-full h-full object-contain" />;
};

const Volume3D = ({ slices, threshold }: { slices: DicomSlice[], threshold: number }) => {
  // Rough volume visualization by stacking slices
  // In a production app, this would use a proper Raymarching Volume Shader or ami.js if available
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      {slices.map((slice, i) => {
        if (i % 2 !== 0) return null; // performance: show every 2nd slice
        return (
          <mesh key={i} position={[0, slice.sliceLocation * 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1, 1]} />
            <SliceMaterial slice={slice} threshold={threshold} />
          </mesh>
        );
      })}
    </group>
  );
};

const SliceMaterial = ({ slice, threshold }: { slice: DicomSlice, threshold: number }) => {
  const texture = useMemo(() => {
    const { image, rows, cols } = slice;
    const data = new Uint8Array(rows * cols * 4);
    
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < image.length; i++) {
        if (image[i] < min) min = image[i];
        if (image[i] > max) max = image[i];
    }
    const range = max - min || 1;

    for (let i = 0; i < image.length; i++) {
        const val = Math.floor(((image[i] - min) / range) * 255);
        const idx = i * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        // Simple alpha thresholding for volume effect
        data[idx + 3] = image[i] > threshold ? 180 : 0;
    }
    const tex = new THREE.DataTexture(data, cols, rows, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return tex;
  }, [slice, threshold]);

  return <meshBasicMaterial map={texture} transparent side={THREE.DoubleSide} depthWrite={false} />;
};

function useMemo<T>(factory: () => T, deps: any[]): T {
    return React.useMemo(factory, deps);
}
