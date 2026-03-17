import React, { useMemo, forwardRef } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { FileData, ToolMode } from '../types';

interface SmileDesignViewerProps {
  file: FileData;
  visible: boolean;
  selected: boolean;
  opacity: number;
  onClick: (point: THREE.Vector3, event: MouseEvent) => void;
  onContextMenu?: (e: THREE.Event) => void;
  cropPlanes?: THREE.Plane[];
}

export const SmileDesignViewer = forwardRef<THREE.Mesh, SmileDesignViewerProps>(({ file, visible, selected, opacity, onClick, onContextMenu, cropPlanes = [] }, ref) => {
  const texture = useLoader(THREE.TextureLoader, file.url || '');
  
  // Calculate aspect ratio to maintain image dimensions
  const aspect = useMemo(() => {
    if (texture.image) {
      return texture.image.width / texture.image.height;
    }
    return 1;
  }, [texture]);

  if (!visible) return null;

  return (
    <mesh 
      ref={ref}
      position={file.position}
      rotation={file.rotation as any}
      scale={[file.scale[0] * aspect, file.scale[1], 1]}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e.point, e.nativeEvent);
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (onContextMenu) onContextMenu(e);
      }}
    >
      <planeGeometry args={[10, 10]} />
      <meshBasicMaterial 
        map={texture} 
        transparent 
        opacity={opacity} 
        side={THREE.DoubleSide} 
        depthWrite={false} // Allow seeing through to models behind if needed, or overlay behavior
        toneMapped={false}
        clippingPlanes={cropPlanes}
      />
      {selected && (
        <lineSegments>
          <edgesGeometry args={[new THREE.PlaneGeometry(10, 10)]} />
          <lineBasicMaterial color="#FA93FA" />
        </lineSegments>
      )}
    </mesh>
  );
});

SmileDesignViewer.displayName = 'SmileDesignViewer';