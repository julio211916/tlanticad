import React, { useMemo, useEffect, forwardRef, useState } from 'react';
import { useLoader, useThree } from '@react-three/fiber';
import { STLLoader } from 'three-stdlib';
import { OBJLoader } from 'three-stdlib';
import { PLYLoader } from 'three-stdlib';
import * as THREE from 'three';
import { FileData, ToolMode, MeshMetadata } from '../types';
import { calculateMeshStats } from '../utils/meshUtils';

interface ModelViewerProps {
  file: FileData;
  visible: boolean;
  selected: boolean;
  onClick: (point: THREE.Vector3, event: MouseEvent) => void;
  onMiddleClick?: (point: THREE.Vector3) => void;
  onContextMenu?: (e: THREE.Event) => void;
  activeTool: ToolMode;
  onMetadataLoaded?: (id: string, metadata: MeshMetadata) => void;
}

export const ModelViewer = forwardRef<THREE.Mesh, ModelViewerProps>(({ file, visible, selected, onClick, onMiddleClick, onContextMenu, activeTool, onMetadataLoaded }, ref) => {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const [hoverPoint, setHoverPoint] = useState<THREE.Vector3 | null>(null);

  // Determine Loader
  const Loader = useMemo(() => {
    if (extension === 'stl') return STLLoader;
    if (extension === 'obj') return OBJLoader;
    if (extension === 'ply') return PLYLoader;
    return null;
  }, [extension]);

  // Load Geometry
  const geometry = useLoader(Loader as any, file.url || '') as THREE.BufferGeometry | THREE.Group;

  // Prepare geometry for rendering
  const meshGeometry = useMemo(() => {
    if (!geometry) return null;
    let finalGeo: THREE.BufferGeometry | null = null;

    if (geometry instanceof THREE.BufferGeometry) {
      geometry.computeVertexNormals();
      // Center the geometry so rotation pivots work correctly
      geometry.center(); 
      finalGeo = geometry;
    } else if (geometry instanceof THREE.Group) {
       // For OBJ which returns a Group, we try to find the first mesh
       geometry.traverse((child) => {
         if ((child as THREE.Mesh).isMesh && !finalGeo) {
           finalGeo = (child as THREE.Mesh).geometry;
           finalGeo.center();
         }
       });
    }
    return finalGeo;
  }, [geometry]);

  // Calculate Statistics
  useEffect(() => {
    if (meshGeometry && onMetadataLoaded && !file.metadata) {
       const stats = calculateMeshStats(meshGeometry);
       onMetadataLoaded(file.id, stats);
    }
  }, [meshGeometry, file.id, file.metadata, onMetadataLoaded]);

  // Clipping Planes
  const clippingPlanes = useMemo(() => {
     if (activeTool === 'CLIP') {
       // Simple Y-plane clip
       const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
       return [plane];
     }
     return [];
  }, [activeTool]);

  if (!visible || !Loader || !meshGeometry) return null;

  return (
    <>
      <mesh 
        ref={ref}
        geometry={meshGeometry} 
        position={file.position}
        rotation={file.rotation as any}
        scale={file.scale}
        onClick={(e) => { 
          e.stopPropagation(); 
          onClick(e.point, e.nativeEvent); 
        }}
        onPointerMove={(e) => {
          if (activeTool === 'SCULPT' && selected) {
            e.stopPropagation();
            setHoverPoint(e.point);
          }
        }}
        onPointerOut={() => setHoverPoint(null)}
        onPointerDown={(e) => {
          if (e.button === 1 && onMiddleClick) { // Middle button
              e.stopPropagation();
              onMiddleClick(e.point);
          }
        }}
        onContextMenu={(e) => {
          e.stopPropagation(); 
          if (onContextMenu) onContextMenu(e);
        }}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial 
          color={selected ? "#FA93FA" : "#cccccc"}
          metalness={0.4}
          roughness={0.5}
          side={THREE.DoubleSide}
          clippingPlanes={clippingPlanes}
          clipShadows={true}
          transparent={file.opacity < 1 || selected}
          opacity={file.opacity * (selected ? 0.9 : 1)}
          wireframe={file.wireframe}
        />
        {activeTool === 'SEGMENT' && selected && (
           <meshBasicMaterial color="#00ff00" wireframe opacity={0.3} transparent />
        )}
      </mesh>
      
      {/* Sculpt Brush Visualizer */}
      {activeTool === 'SCULPT' && selected && hoverPoint && (
        <mesh position={hoverPoint}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshBasicMaterial color="red" transparent opacity={0.5} depthTest={false} />
        </mesh>
      )}
    </>
  );
});

ModelViewer.displayName = 'ModelViewer';