import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Syringe, Settings, Crosshair, ArrowDown, RotateCw, Check } from 'lucide-react';
import clsx from 'clsx';
import { ThemeMode } from '../types';
import { useToast } from './ui/use-toast';

interface ImplantModuleProps {
  themeMode: ThemeMode;
  onClose: () => void;
}

export const ImplantModule: React.FC<ImplantModuleProps> = ({ themeMode, onClose }) => {
  const { toast } = useToast();
  const [implantType, setImplantType] = useState('bone_level');
  const [diameter, setDiameter] = useState(4.1);
  const [length, setLength] = useState(10);
  const [angulation, setAngulation] = useState(0);
  const [depth, setDepth] = useState(0);

  const handlePlaceImplant = () => {
    toast(`Placed ${implantType} Implant (${diameter}x${length}mm)`, "success");
    onClose();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={clsx(
        "absolute left-16 top-24 bottom-24 w-80 rounded-lg border shadow-2xl z-40 flex flex-col overflow-hidden",
        themeMode === 'dark' ? "bg-surface border-border text-text-primary" : "bg-surface border-border text-text-primary"
      )}
    >
      <div className="p-4 border-b border-border flex items-center justify-between bg-surface-raised">
        <div className="flex items-center gap-2">
          <Syringe size={18} className="text-text-display" />
          <h3 className="font-display tracking-tight font-semibold text-text-primary">Implant Planning</h3>
        </div>
        <button onClick={onClose} className="text-text-secondary hover:text-text-primary transition-colors">✕</button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-6 bg-surface">
        {/* Implant Type */}
        <div className="flex flex-col gap-2">
          <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">Implant Type</label>
          <select 
            value={implantType}
            onChange={(e) => setImplantType(e.target.value)}
            className="w-full p-2 rounded bg-surface-raised border border-border-visible outline-none text-sm font-mono text-text-primary focus:border-text-display transition-colors"
          >
            <option value="bone_level">Bone Level Tapered</option>
            <option value="tissue_level">Tissue Level</option>
            <option value="zygomatic">Zygomatic</option>
            <option value="mini">Mini Implant</option>
          </select>
        </div>

        {/* Dimensions */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">Diameter (mm)</label>
            <input 
              type="number" 
              step="0.1"
              value={diameter}
              onChange={(e) => setDiameter(parseFloat(e.target.value))}
              className="w-full p-2 rounded bg-surface-raised border border-border-visible outline-none text-sm font-mono text-text-primary focus:border-text-display transition-colors"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">Length (mm)</label>
            <input 
              type="number" 
              step="0.5"
              value={length}
              onChange={(e) => setLength(parseFloat(e.target.value))}
              className="w-full p-2 rounded bg-surface-raised border border-border-visible outline-none text-sm font-mono text-text-primary focus:border-text-display transition-colors"
            />
          </div>
        </div>

        {/* Angulation & Depth */}
        <div className="flex flex-col gap-4 border-t border-border pt-4">
          <h4 className="text-[11px] font-mono uppercase tracking-widest text-text-secondary flex items-center gap-2"><Crosshair size={14} /> Placement</h4>
          
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[11px] font-mono uppercase tracking-widest text-text-primary">
              <span>Angulation</span>
              <span>{angulation}°</span>
            </div>
            <input 
              type="range" 
              min="-45" max="45" 
              value={angulation}
              onChange={(e) => setAngulation(parseFloat(e.target.value))}
              className="w-full accent-text-display"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[11px] font-mono uppercase tracking-widest text-text-primary">
              <span>Depth Offset</span>
              <span>{depth} mm</span>
            </div>
            <input 
              type="range" 
              min="-5" max="5" step="0.1"
              value={depth}
              onChange={(e) => setDepth(parseFloat(e.target.value))}
              className="w-full accent-text-display"
            />
          </div>
        </div>

        <button 
          onClick={handlePlaceImplant}
          className="mt-4 w-full py-3 bg-text-display text-black font-mono text-xs uppercase tracking-widest font-bold rounded hover:bg-white transition-colors flex items-center justify-center gap-2"
        >
          <Check size={16} /> Place Implant
        </button>
      </div>
    </motion.div>
  );
};
