import JSZip from 'jszip';
import { FileData } from '../types';
import { v4 as uuidv4 } from 'uuid';

export const handleFileUpload = async (file: File): Promise<FileData[]> => {
  const files: FileData[] = [];
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith('.zip')) {
    const zip = new JSZip();
    try {
      const contents = await zip.loadAsync(file);
      const entries = Object.keys(contents.files);
      
      const dicomBuffers: { [folder: string]: { name: string, buffer: ArrayBuffer }[] } = {};
      
      for (const filename of entries) {
        if (!contents.files[filename].dir) {
          const type = getFileType(filename);
          if (type === 'DICOM') {
            const folder = filename.split('/').slice(0, -1).join('/') || 'root';
            if (!dicomBuffers[folder]) dicomBuffers[folder] = [];
            const blob = await contents.files[filename].async('blob');
            const buffer = await blob.arrayBuffer();
            dicomBuffers[folder].push({ name: filename, buffer });
          } else if (type) {
            const blob = await contents.files[filename].async('blob');
            const buffer = await blob.arrayBuffer();
            files.push(createFileData(filename, type, blob, buffer));
          }
        }
      }

      for (const folder in dicomBuffers) {
        const items = dicomBuffers[folder];
        items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        
        const first = items[0];
        const seriesFileData = createFileData(`${folder} (DICOM Series)`, 'DICOM', null, first.buffer);
        seriesFileData.buffers = items.map(i => i.buffer);
        files.push(seriesFileData);
      }

    } catch (e) {
      console.error("Error unzipping", e);
    }
  } else {
    const buffer = await file.arrayBuffer();
    const type = getFileType(fileName);
    if (type) {
      files.push(createFileData(file.name, type, file, buffer));
    }
  }

  return files;
};

const createFileData = (name: string, type: 'DICOM' | 'MODEL' | 'IMAGE', blob: Blob | File | null, buffer: ArrayBuffer): FileData => {
  return {
    id: uuidv4(),
    name: name,
    type: type,
    url: blob ? URL.createObjectURL(blob) : undefined,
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
};

const getFileType = (filename: string): 'DICOM' | 'MODEL' | 'IMAGE' | null => {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (['dcm', 'dicom', 'ima'].includes(ext || '')) return 'DICOM';
  if (['obj', 'stl', 'glb', 'gltf', 'ply'].includes(ext || '')) return 'MODEL';
  if (['png', 'jpg', 'jpeg'].includes(ext || '')) return 'IMAGE';
  return null;
};