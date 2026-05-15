import React, { useMemo, useEffect, forwardRef, useState, useRef } from 'react';
import { useLoader, useThree } from '@react-three/fiber';
import { STLLoader, OBJLoader, PLYLoader, SimplifyModifier, TessellateModifier } from 'three-stdlib';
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
  onSculptStart?: () => void;
  onSculptEnd?: () => void;
  cropPlanes?: THREE.Plane[];
}

const Voxelizer = ({ geometry, file, selected }: { geometry: THREE.BufferGeometry, file: FileData, selected: boolean }) => {
  const voxelSize = 0.5;
  const instancedMeshRef = React.useRef<THREE.InstancedMesh>(null);
  
  const voxelData = useMemo(() => {
    geometry.computeBoundingBox();
    const positions: THREE.Vector3[] = [];
    const posAttribute = geometry.getAttribute('position');
    const step = Math.max(1, Math.floor(posAttribute.count / 10000)); 
    for (let i = 0; i < posAttribute.count; i += step) {
      const v = new THREE.Vector3().fromBufferAttribute(posAttribute, i);
      v.x = Math.round(v.x / voxelSize) * voxelSize;
      v.y = Math.round(v.y / voxelSize) * voxelSize;
      v.z = Math.round(v.z / voxelSize) * voxelSize;
      positions.push(v);
    }
    
    const unique = [];
    const set = new Set();
    for (const p of positions) {
      const key = `${p.x},${p.y},${p.z}`;
      if (!set.has(key)) {
        set.add(key);
        unique.push(p);
      }
    }
    return unique;
  }, [geometry, voxelSize]);

  useEffect(() => {
    if (instancedMeshRef.current) {
      const dummy = new THREE.Object3D();
      voxelData.forEach((pos, i) => {
        dummy.position.copy(pos);
        dummy.updateMatrix();
        instancedMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      instancedMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [voxelData]);

  return (
    <instancedMesh 
      ref={instancedMeshRef} 
      args={[undefined as any, undefined as any, voxelData.length]}
      position={file.position}
      rotation={file.rotation as any}
      scale={file.scale}
    >
      <boxGeometry args={[voxelSize * 0.9, voxelSize * 0.9, voxelSize * 0.9]} />
      <meshStandardMaterial color={selected ? "#FA93FA" : "#cccccc"} />
    </instancedMesh>
  );
};

export const ModelViewer = forwardRef<THREE.Mesh, ModelViewerProps>(({ file, visible, selected, onClick, onMiddleClick, onContextMenu, activeTool, onMetadataLoaded, onSculptStart, onSculptEnd, cropPlanes = [] }, ref) => {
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
  const [meshGeometry, setMeshGeometry] = useState<THREE.BufferGeometry | null>(null);
  const historyRef = useRef<THREE.BufferGeometry[]>([]);
  const historyIndexRef = useRef<number>(-1);

  useEffect(() => {
    if (!geometry) return;
    let finalGeo: THREE.BufferGeometry | null = null;

    if (geometry instanceof THREE.BufferGeometry) {
      const cloned = geometry.clone();
      cloned.computeVertexNormals();
      cloned.center(); 
      finalGeo = cloned;
    } else if (geometry instanceof THREE.Group) {
       geometry.traverse((child) => {
         if ((child as THREE.Mesh).isMesh && !finalGeo) {
           finalGeo = (child as THREE.Mesh).geometry.clone();
           finalGeo.center();
         }
       });
    }
    
    if (finalGeo) {
      setMeshGeometry(finalGeo);
      historyRef.current = [finalGeo.clone()];
      historyIndexRef.current = 0;
    }
  }, [geometry]);

  const saveHistory = (geo: THREE.BufferGeometry) => {
    const newHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
    newHistory.push(geo.clone());
    historyRef.current = newHistory;
    historyIndexRef.current = newHistory.length - 1;
  };

  useEffect(() => {
    if (file.action && meshGeometry) {
      if (file.action.type === 'OPTIMIZE') {
         try {
           const modifier = new SimplifyModifier();
           const count = meshGeometry.attributes.position.count;
           const simplified = modifier.modify(meshGeometry, Math.floor(count * 0.5));
           setMeshGeometry(simplified);
           saveHistory(simplified);
         } catch (e) {
           console.error("Optimization failed", e);
         }
      } else if (file.action.type === 'SUBDIVIDE') {
         try {
           // We use TessellateModifier to subdivide mesh.
           // It breaks down faces with edges longer than maxEdgeLength.
           // A default of 0.1 for maxEdgeLength and multiple iterations provides good subdivision.
           const modifier = new TessellateModifier(0.1, 2);
           const subdivided = modifier.modify(meshGeometry);
           setMeshGeometry(subdivided);
           saveHistory(subdivided);
         } catch (e) {
           console.error("Subdivision failed", e);
         }
      } else if (file.action.type === 'UNDO') {
         if (historyIndexRef.current > 0) {
           historyIndexRef.current -= 1;
           setMeshGeometry(historyRef.current[historyIndexRef.current].clone());
         }
      } else if (file.action.type === 'REDO') {
         if (historyIndexRef.current < historyRef.current.length - 1) {
           historyIndexRef.current += 1;
           setMeshGeometry(historyRef.current[historyIndexRef.current].clone());
         }
      }
    }
  }, [file.action]);

  const [isSculpting, setIsSculpting] = useState(false);
  const sculptRadius = 1.0;
  const sculptStrength = 0.1;

  const sculptMesh = (point: THREE.Vector3) => {
    if (!meshGeometry) return;
    const positionAttribute = meshGeometry.getAttribute('position');
    const normalAttribute = meshGeometry.getAttribute('normal');
    if (!positionAttribute || !normalAttribute) return;

    // Convert point to local space
    const localPoint = point.clone();
    if (ref && typeof ref !== 'function' && ref.current) {
      ref.current.worldToLocal(localPoint);
    }

    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    let modified = false;

    for (let i = 0; i < positionAttribute.count; i++) {
      v.fromBufferAttribute(positionAttribute, i);
      const dist = v.distanceTo(localPoint);
      
      if (dist < sculptRadius) {
        n.fromBufferAttribute(normalAttribute, i);
        // Falloff
        const intensity = (1 - dist / sculptRadius) * sculptStrength;
        v.addScaledVector(n, intensity);
        positionAttribute.setXYZ(i, v.x, v.y, v.z);
        modified = true;
      }
    }

    if (modified) {
      positionAttribute.needsUpdate = true;
      meshGeometry.computeVertexNormals();
    }
  };

  // Calculate Statistics
  useEffect(() => {
    if (meshGeometry && onMetadataLoaded && !file.metadata) {
       const stats = calculateMeshStats(meshGeometry);
       onMetadataLoaded(file.id, stats);
    }
  }, [meshGeometry, file.id, file.metadata, onMetadataLoaded]);

  // Clipping Planes
  const clippingPlanes = useMemo(() => {
     let planes: THREE.Plane[] = [...cropPlanes];
     if (activeTool === 'CLIP') {
       // Simple Y-plane clip
       planes.push(new THREE.Plane(new THREE.Vector3(0, -1, 0), 0));
     }
     if (activeTool === 'BOOLEAN_CUT') {
       // Simple visual box cut
       planes.push(
         new THREE.Plane(new THREE.Vector3(1, 0, 0), 1),
         new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1),
         new THREE.Plane(new THREE.Vector3(0, 1, 0), 1),
         new THREE.Plane(new THREE.Vector3(0, -1, 0), 1)
       );
     }
     return planes;
  }, [activeTool, cropPlanes]);

  if (!visible || !Loader || !meshGeometry) return null;

  return (
    <>
      {file.isVoxelized ? (
        <Voxelizer geometry={meshGeometry} file={file} selected={selected} />
      ) : file.isPointCloud ? (
        <points
          ref={ref as any}
          geometry={meshGeometry}
          position={file.position}
          rotation={file.rotation as any}
          scale={file.scale}
          onClick={(e) => { 
            e.stopPropagation(); 
            onClick(e.point, e.nativeEvent); 
          }}
        >
          <pointsMaterial color={selected ? "#FA93FA" : "#cccccc"} size={0.05} sizeAttenuation={true} />
        </points>
      ) : (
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
              if (isSculpting) {
                sculptMesh(e.point);
              }
            }
          }}
          onPointerOut={() => {
            setHoverPoint(null);
            if (isSculpting) {
              setIsSculpting(false);
              if (onSculptEnd) onSculptEnd();
            }
          }}
          onPointerDown={(e) => {
            if (activeTool === 'SCULPT' && selected && e.button === 0) {
              e.stopPropagation();
              setIsSculpting(true);
              if (onSculptStart) onSculptStart();
              sculptMesh(e.point);
            } else if (e.button === 1 && onMiddleClick) { // Middle button
                e.stopPropagation();
                onMiddleClick(e.point);
            }
          }}
          onPointerUp={() => {
            if (isSculpting) {
              setIsSculpting(false);
              if (onSculptEnd) onSculptEnd();
              if (meshGeometry) saveHistory(meshGeometry);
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
            clipIntersection={activeTool === 'BOOLEAN_CUT'}
            clipShadows={true}
            transparent={file.opacity < 1 || selected || file.isSegmented}
            opacity={file.opacity * (selected ? 0.9 : 1)}
            wireframe={file.wireframe}
          />
          {(activeTool === 'SEGMENT' || file.isSegmented) && selected && (
             <meshBasicMaterial color={file.isSegmented ? "#FA93FA" : "#00ff00"} wireframe opacity={0.3} transparent />
          )}
        </mesh>
      )}
      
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