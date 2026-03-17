import React from 'react';
import { FileData } from '../types';
import { Settings2, Eye, EyeOff, Grid3X3 } from 'lucide-react';
import clsx from 'clsx';

interface PropertiesPanelProps {
  file: FileData | null;
  onUpdate: (id: string, prop: Partial<FileData>) => void;
  themeMode: 'dark' | 'light';
}

export function PropertiesPanel({ file, onUpdate, themeMode }: PropertiesPanelProps) {
  if (!file) return null;

  const handleVectorChange = (
    property: 'position' | 'rotation' | 'scale',
    index: number,
    value: string
  ) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    if (isNaN(numValue)) return;

    const newVector = [...file[property]] as [number, number, number];
    
    // For rotation, convert degrees to radians
    if (property === 'rotation') {
      newVector[index] = (numValue * Math.PI) / 180;
    } else {
      newVector[index] = numValue;
    }

    onUpdate(file.id, { [property]: newVector });
  };

  const renderVectorInput = (
    label: string,
    property: 'position' | 'rotation' | 'scale',
    step: number = 0.1
  ) => {
    const vector = file[property];
    // Convert rotation from radians to degrees for display
    const displayVector = property === 'rotation' 
      ? vector.map(v => (v * 180) / Math.PI) 
      : vector;

    return (
      <div className="flex flex-col gap-1 mb-3">
        <span className={clsx("text-xs font-medium", themeMode === 'dark' ? "text-gray-400" : "text-gray-500")}>
          {label}
        </span>
        <div className="grid grid-cols-3 gap-2">
          {['X', 'Y', 'Z'].map((axis, i) => (
            <div key={axis} className="relative flex items-center">
              <span className={clsx(
                "absolute left-2 text-[10px] font-bold",
                axis === 'X' ? "text-red-400" : axis === 'Y' ? "text-green-400" : "text-blue-400"
              )}>
                {axis}
              </span>
              <input
                type="number"
                step={step}
                value={Number(displayVector[i].toFixed(2))}
                onChange={(e) => handleVectorChange(property, i, e.target.value)}
                className={clsx(
                  "w-full pl-5 pr-1 py-1 text-xs rounded border transition-colors outline-none",
                  themeMode === 'dark' 
                    ? "bg-black/40 border-white/10 text-white focus:border-[#FA93FA]/50" 
                    : "bg-white border-black/10 text-black focus:border-[#FA93FA]/50"
                )}
              />
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={clsx(
      "absolute right-6 bottom-24 h-80 w-64 rounded-2xl flex flex-col overflow-hidden backdrop-blur-xl border shadow-2xl transition-all duration-300 z-40",
      themeMode === 'dark' ? "bg-black/60 border-white/10" : "bg-white/60 border-black/10"
    )}>
      <div className={clsx(
        "p-4 border-b flex items-center gap-2",
        themeMode === 'dark' ? "border-white/10" : "border-black/10"
      )}>
        <Settings2 size={16} className={themeMode === 'dark' ? "text-gray-400" : "text-gray-500"} />
        <h3 className={clsx("font-semibold truncate", themeMode === 'dark' ? "text-white" : "text-black")}>
          {file.name}
        </h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        {/* Transform Properties */}
        {renderVectorInput('Position', 'position', 1)}
        {renderVectorInput('Rotation (°)', 'rotation', 5)}
        {renderVectorInput('Scale', 'scale', 0.1)}

        <div className={clsx("h-px my-4", themeMode === 'dark' ? "bg-white/10" : "bg-black/10")} />

        {/* Display Properties */}
        <div className="flex flex-col gap-3">
          <span className={clsx("text-xs font-medium", themeMode === 'dark' ? "text-gray-400" : "text-gray-500")}>
            Display
          </span>
          
          <div className="flex items-center justify-between">
            <span className={clsx("text-xs", themeMode === 'dark' ? "text-gray-300" : "text-gray-600")}>Opacity</span>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.05"
              value={file.opacity}
              onChange={(e) => onUpdate(file.id, { opacity: parseFloat(e.target.value) })}
              className="w-32 accent-[#FA93FA]"
            />
          </div>

          <div className="flex gap-2 mt-2">
            <button
              onClick={() => onUpdate(file.id, { visible: !file.visible })}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-medium transition-colors border",
                file.visible 
                  ? (themeMode === 'dark' ? "bg-white/20 border-white/20 text-white" : "bg-black/10 border-black/20 text-black")
                  : (themeMode === 'dark' ? "bg-transparent border-white/10 text-gray-400 hover:bg-white/5" : "bg-transparent border-black/10 text-gray-500 hover:bg-black/5")
              )}
            >
              {file.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              {file.visible ? 'Visible' : 'Hidden'}
            </button>
            
            <button
              onClick={() => onUpdate(file.id, { wireframe: !file.wireframe })}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-medium transition-colors border",
                file.wireframe 
                  ? (themeMode === 'dark' ? "bg-white/20 border-white/20 text-white" : "bg-black/10 border-black/20 text-black")
                  : (themeMode === 'dark' ? "bg-transparent border-white/10 text-gray-400 hover:bg-white/5" : "bg-transparent border-black/10 text-gray-500 hover:bg-black/5")
              )}
            >
              <Grid3X3 size={14} />
              Wireframe
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
