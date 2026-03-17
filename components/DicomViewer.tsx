import React, { useEffect, useState, useMemo, useRef, forwardRef } from 'react';
import * as THREE from 'three';
// @ts-ignore
import * as daikon from 'daikon';
import { FileData, DicomMetadata } from '../types';

interface DicomViewerProps {
  file: FileData;
  visible: boolean;
  onMiddleClick?: (point: THREE.Vector3) => void;
  onMetadataLoaded?: (id: string, metadata: DicomMetadata) => void;
  onClick?: (point: THREE.Vector3, event: MouseEvent) => void;
  cropPlanes?: THREE.Plane[];
}

export const DicomViewer = forwardRef<THREE.Mesh, DicomViewerProps>(({ file, visible, onMiddleClick, onMetadataLoaded, onClick, cropPlanes = [] }, ref) => {
  const [texture, setTexture] = useState<THREE.DataTexture | null>(null);
  const [parsedSeries, setParsedSeries] = useState<any[]>([]);
  const meshRef = useRef<THREE.Mesh>(null);

  // Parse DICOM Series
  useEffect(() => {
    if (file.type !== 'DICOM' || !file.buffer) return;

    const parseFile = (buffer: ArrayBuffer) => {
      try {
        const data = new DataView(buffer);
        return daikon.Series.parseImage(data);
      } catch (e) {
        console.error("Error parsing DICOM image:", e);
        return null;
      }
    };

    let series: any[] = [];
    
    if (file.buffers && file.buffers.length > 0) {
      // It's a series of files
      series = file.buffers.map(b => parseFile(b)).filter(img => img !== null);
    } else {
      // Single file
      const img = parseFile(file.buffer);
      if (img) series = [img];
    }

    // Sort series by instance number or slice location
    series.sort((a, b) => {
       return a.getImageNumber() - b.getImageNumber();
    });

    setParsedSeries(series);

    if (series.length > 0 && onMetadataLoaded && !file.dicomMetadata) {
      const first = series[0];
      onMetadataLoaded(file.id, {
        patientName: first.getPatientName(),
        studyDate: first.getStudyDate(),
        modality: first.getModality(),
        dimensions: `${first.getCols()}x${first.getRows()}`,
        sliceCount: series.length
      });
    }
  }, [file.id, file.buffer, file.buffers, file.type, onMetadataLoaded, file.dicomMetadata]);

  // Update Texture based on slice index and windowing
  useEffect(() => {
    if (parsedSeries.length === 0) return;

    const index = Math.min(Math.max(file.sliceIndex || 0, 0), parsedSeries.length - 1);
    const image = parsedSeries[index];

    if (!image) return;

    // Get raw pixel data
    const rawData = image.getInterpretedData(); // float array
    const rows = image.getRows();
    const cols = image.getCols();
    
    // Create RGBA buffer for Three.js
    const size = rows * cols;
    const data = new Uint8Array(size * 4);

    // Apply Window/Level
    // Default from file if not overridden, else use file state
    const wc = file.windowCenter; 
    const ww = file.windowWidth;
    
    const min = wc - ww / 2;
    const max = wc + ww / 2;
    const range = max - min;

    let minVal = Infinity;
    let maxVal = -Infinity;

    for (let i = 0; i < size; i++) {
        let val = rawData[i];
        
        // Normalize to 0-255 based on window
        let norm = ((val - min) / range) * 255;
        norm = Math.min(Math.max(norm, 0), 255);

        data[i * 4] = norm;     // R
        data[i * 4 + 1] = norm; // G
        data[i * 4 + 2] = norm; // B
        data[i * 4 + 3] = 255;  // A

        if(val < minVal) minVal = val;
        if(val > maxVal) maxVal = val;
    }

    const tex = new THREE.DataTexture(data, cols, rows, THREE.RGBAFormat);
    tex.needsUpdate = true;
    tex.flipY = true; 
    setTexture(tex);

  }, [parsedSeries, file.sliceIndex, file.windowCenter, file.windowWidth]);

  if (!visible || !texture) return null;

  // Render a plane
  // Scale it to match physical dimensions if available, or just standard size
  // Assuming 1 pixel = 1mm for simplicity if pixel spacing missing
  // In real app, read pixelSpacing from DICOM tags
  
  const width = texture.image.width / 100; // Scale down for view
  const height = texture.image.height / 100;

  return (
    <mesh 
      ref={ref}
      position={file.position}
      rotation={file.rotation as any}
      scale={file.scale}
      onClick={(e) => {
         if (onClick) {
             e.stopPropagation();
             onClick(e.point, e.nativeEvent);
         }
      }}
      onPointerDown={(e) => {
         if (e.button === 1 && onMiddleClick) {
             e.stopPropagation();
             onMiddleClick(e.point);
         }
      }}
    >
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} side={THREE.DoubleSide} clippingPlanes={cropPlanes} clipIntersection={false} />
      {/* Selection outline */}
      <lineSegments>
        <edgesGeometry args={[new THREE.PlaneGeometry(width, height)]} />
        <lineBasicMaterial color="#444" transparent opacity={0.5} />
      </lineSegments>
    </mesh>
  );
});

DicomViewer.displayName = 'DicomViewer';