import React, { useState } from 'react';
import { FileData, THEME } from '../types';
import { Eye, EyeOff, Folder, File, GripVertical, ChevronRight, ChevronDown, Plus, Trash2 } from 'lucide-react';
import clsx from 'clsx';

interface FileManagerProps {
  files: FileData[];
  setFiles: React.Dispatch<React.SetStateAction<FileData[]>>;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  themeMode: 'dark' | 'light';
}

export function FileManager({ files, setFiles, selectedId, setSelectedId, themeMode }: FileManagerProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    setDragOverId(id);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    setDraggedId(null);
    setDragOverId(null);

    if (sourceId === targetId) return;

    const sourceFile = files.find(f => f.id === sourceId);
    const targetFile = files.find(f => f.id === targetId);

    if (!sourceFile || !targetFile) return;

    // Prevent cycles: check if target is a descendant of source
    let currentTarget: FileData | undefined = targetFile;
    while (currentTarget) {
      if (currentTarget.id === sourceId) {
        // Target is inside source, cannot drop
        return;
      }
      currentTarget = currentTarget.parentId ? files.find(f => f.id === currentTarget!.parentId) : undefined;
    }

    let newFiles = [...files];
    const sourceIndex = newFiles.findIndex(f => f.id === sourceId);
    const targetIndex = newFiles.findIndex(f => f.id === targetId);

    // Remove source
    newFiles.splice(sourceIndex, 1);

    if (targetFile.type === 'GROUP') {
      // Add to group
      sourceFile.parentId = targetId;
      newFiles.push(sourceFile);
    } else {
      // Reorder
      sourceFile.parentId = targetFile.parentId;
      const newTargetIndex = newFiles.findIndex(f => f.id === targetId);
      newFiles.splice(newTargetIndex, 0, sourceFile);
    }

    setFiles(newFiles);
  };

  const createGroup = () => {
    const newGroup: FileData = {
      id: `group-${Date.now()}`,
      name: 'New Group',
      type: 'GROUP',
      visible: true,
      opacity: 1,
      wireframe: false,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      windowCenter: 0,
      windowWidth: 0,
      sliceIndex: 0,
      isExpanded: true,
    };
    setFiles([...files, newGroup]);
  };

  const toggleVisibility = (id: string) => {
    setFiles(files.map(f => {
      if (f.id === id) {
        return { ...f, visible: !f.visible };
      }
      return f;
    }));
  };

  const toggleExpand = (id: string) => {
    setFiles(files.map(f => f.id === id ? { ...f, isExpanded: !f.isExpanded } : f));
  };

  const deleteFile = (id: string) => {
    const getDescendantIds = (parentId: string): string[] => {
      const children = files.filter(f => f.parentId === parentId).map(f => f.id);
      return children.reduce((acc, childId) => [...acc, ...getDescendantIds(childId)], children);
    };

    const idsToDelete = [id, ...getDescendantIds(id)];
    setFiles(files.filter(f => !idsToDelete.includes(f.id)));
    if (selectedId && idsToDelete.includes(selectedId)) setSelectedId(null);
  };

  const renderItem = (file: FileData, level: number = 0) => {
    const isGroup = file.type === 'GROUP';
    const children = files.filter(f => f.parentId === file.id);
    const isSelected = selectedId === file.id;
    const isDraggedOver = dragOverId === file.id;

    return (
      <div key={file.id}>
        <div
          draggable
          onDragStart={(e) => handleDragStart(e, file.id)}
          onDragOver={(e) => handleDragOver(e, file.id)}
          onDrop={(e) => handleDrop(e, file.id)}
          onClick={() => setSelectedId(file.id)}
          className={clsx(
            "flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors text-sm",
            isSelected 
              ? (themeMode === 'dark' ? "bg-white/20" : "bg-black/10") 
              : (themeMode === 'dark' ? "hover:bg-white/5" : "hover:bg-black/5"),
            isDraggedOver && "border-2 border-[#FA93FA]",
            themeMode === 'dark' ? "text-gray-200" : "text-gray-800"
          )}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
        >
          <GripVertical size={14} className="text-gray-500 cursor-grab active:cursor-grabbing shrink-0" />
          
          {isGroup && (
            <button onClick={(e) => { e.stopPropagation(); toggleExpand(file.id); }} className={clsx("p-0.5 rounded shrink-0", themeMode === 'dark' ? "hover:bg-white/10" : "hover:bg-black/10")}>
              {file.isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          )}

          {isGroup ? <Folder size={14} className="text-yellow-500 shrink-0" /> : <File size={14} className="text-blue-400 shrink-0" />}
          
          <span className="flex-1 truncate">{file.name}</span>
          
          <button onClick={(e) => { e.stopPropagation(); toggleVisibility(file.id); }} className={clsx("p-1 rounded shrink-0", themeMode === 'dark' ? "text-gray-400 hover:text-white hover:bg-white/10" : "text-gray-500 hover:text-black hover:bg-black/10")}>
            {file.visible ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
          <button onClick={(e) => { e.stopPropagation(); deleteFile(file.id); }} className={clsx("p-1 rounded shrink-0", themeMode === 'dark' ? "text-gray-400 hover:text-red-400 hover:bg-red-500/20" : "text-gray-500 hover:text-red-500 hover:bg-red-500/10")}>
            <Trash2 size={14} />
          </button>
        </div>
        
        {isGroup && file.isExpanded && (
          <div className="flex flex-col gap-1 mt-1">
            {children.map(child => renderItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const rootFiles = files.filter(f => !f.parentId);

  return (
    <div className={clsx(
      "absolute right-6 top-24 w-64 rounded-2xl flex flex-col overflow-hidden backdrop-blur-xl border shadow-2xl transition-all duration-300 z-40",
      selectedId ? "bottom-[27rem]" : "bottom-24",
      themeMode === 'dark' ? "bg-black/60 border-white/10" : "bg-white/60 border-black/10"
    )}>
      <div className={clsx(
        "p-4 border-b flex justify-between items-center",
        themeMode === 'dark' ? "border-white/10" : "border-black/10"
      )}>
        <h3 className={clsx("font-semibold", themeMode === 'dark' ? "text-white" : "text-black")}>Layers</h3>
        <button onClick={createGroup} className={clsx("p-1.5 rounded-lg transition-colors", themeMode === 'dark' ? "hover:bg-white/10 text-gray-400 hover:text-white" : "hover:bg-black/10 text-gray-500 hover:text-black")} title="New Group">
          <Plus size={16} />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
        {rootFiles.length === 0 ? (
          <div className="text-center p-4 text-sm text-gray-500">No files loaded</div>
        ) : (
          rootFiles.map(f => renderItem(f))
        )}
        
        {/* Drop zone at the bottom to move items to root */}
        <div 
          className="h-8 mt-2 rounded-lg border-2 border-dashed border-transparent hover:border-gray-500 transition-colors"
          onDragOver={(e) => { e.preventDefault(); setDragOverId('root'); }}
          onDrop={(e) => {
            e.preventDefault();
            const sourceId = e.dataTransfer.getData('text/plain');
            setDraggedId(null);
            setDragOverId(null);
            setFiles(files.map(f => f.id === sourceId ? { ...f, parentId: undefined } : f));
          }}
        />
      </div>
    </div>
  );
}
