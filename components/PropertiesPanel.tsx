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
        <span className={clsx("text-[11px] font-mono uppercase tracking-widest text-text-secondary")}>
          {label}
        </span>
        <div className="grid grid-cols-3 gap-2">
          {['X', 'Y', 'Z'].map((axis, i) => (
            <div key={axis} className="relative flex items-center">
              <span className={clsx(
                "absolute left-2 text-[10px] font-mono",
                axis === 'X' ? "text-error" : axis === 'Y' ? "text-success" : "text-accent"
              )}>
                {axis}
              </span>
              <input
                type="number"
                step={step}
                value={Number(displayVector[i].toFixed(2))}
                onChange={(e) => handleVectorChange(property, i, e.target.value)}
                className={clsx(
                  "w-full pl-5 pr-1 py-1 text-xs font-mono rounded border transition-colors outline-none",
                  "bg-surface border-border-visible text-text-primary focus:border-text-primary"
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
      "absolute right-6 bottom-24 h-auto max-h-[400px] w-64 rounded-lg flex flex-col overflow-hidden bg-surface border border-border transition-all duration-300 z-40"
    )}>
      <div className={clsx(
        "p-4 border-b border-border flex items-center gap-2"
      )}>
        <Settings2 size={16} className={"text-text-secondary"} />
        <h3 className={clsx("font-mono text-sm truncate text-text-primary")}>
          {file.name}
        </h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        {/* Transform Properties */}
        {renderVectorInput('Position', 'position', 1)}
        {renderVectorInput('Rotation (°)', 'rotation', 5)}
        {renderVectorInput('Scale', 'scale', 0.1)}

        <div className={clsx("h-px my-4 bg-border")} />

        {/* Display Properties */}
        <div className="flex flex-col gap-3">
          <span className={clsx("text-[11px] font-mono uppercase tracking-widest text-text-secondary")}>
            Display
          </span>
          
          <div className="flex items-center justify-between">
            <span className={clsx("text-xs font-mono text-text-secondary")}>Opacity</span>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.05"
              value={file.opacity}
              onChange={(e) => onUpdate(file.id, { opacity: parseFloat(e.target.value) })}
              className="w-32 accent-text-display"
            />
          </div>

          <div className="flex gap-2 mt-2">
            <button
              onClick={() => onUpdate(file.id, { visible: !file.visible })}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 py-1.5 rounded text-[11px] font-mono uppercase tracking-widest transition-colors border",
                file.visible 
                  ? "bg-text-display border-text-display text-black"
                  : "bg-transparent border-border-visible text-text-secondary hover:bg-surface-raised"
              )}
            >
              {file.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              {file.visible ? 'Visible' : 'Hidden'}
            </button>
            
            <button
              onClick={() => onUpdate(file.id, { wireframe: !file.wireframe })}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 py-1.5 rounded text-[11px] font-mono uppercase tracking-widest transition-colors border",
                file.wireframe 
                  ? "bg-text-display border-text-display text-black"
                  : "bg-transparent border-border-visible text-text-secondary hover:bg-surface-raised"
              )}
            >
              <Grid3X3 size={14} />
              Wireframe
            </button>
          </div>
        </div>

        <div className={clsx("h-px my-4 bg-border")} />

        {/* Geometry Properties */}
        <div className="flex flex-col gap-3">
          <span className={clsx("text-[11px] font-mono uppercase tracking-widest text-text-secondary")}>
            Geometry Tools
          </span>
          
          <div className="flex gap-2">
            <button
              onClick={() => onUpdate(file.id, { action: { type: 'SUBDIVIDE', timestamp: Date.now() } })}
              className="flex-1 flex items-center justify-center gap-2 py-1.5 rounded text-[11px] font-mono uppercase tracking-widest bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 transition-colors border border-blue-500/20"
            >
              Subdivide
            </button>
            
            <button
              onClick={() => onUpdate(file.id, { action: { type: 'OPTIMIZE', timestamp: Date.now() } })}
              className="flex-1 flex items-center justify-center gap-2 py-1.5 rounded text-[11px] font-mono uppercase tracking-widest bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 transition-colors border border-orange-500/20"
            >
              Optimize
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
