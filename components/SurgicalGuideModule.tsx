import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Target, Layers, Settings, Download, Check, Eye } from 'lucide-react';
import clsx from 'clsx';
import { ThemeMode } from '../types';
import { useToast } from './ui/use-toast';

interface SurgicalGuideModuleProps {
  themeMode: ThemeMode;
  onClose: () => void;
}

export const SurgicalGuideModule: React.FC<SurgicalGuideModuleProps> = ({ themeMode, onClose }) => {
  const { toast } = useToast();
  const [thickness, setThickness] = useState(2.0);
  const [offset, setOffset] = useState(0.1);
  const [sleeveDiameter, setSleeveDiameter] = useState(5.0);
  const [showDicom, setShowDicom] = useState(true);

  const handleGenerateGuide = () => {
    toast("Generating Surgical Guide...", "info");
    setTimeout(() => {
      toast("Surgical Guide generated successfully!", "success");
    }, 1500);
  };

  const handleExportGuide = () => {
    toast("Exporting Surgical Guide STL...", "success");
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
          <Target size={18} className="text-text-display" />
          <h3 className="font-display tracking-tight font-semibold text-text-primary">Surgical Guide</h3>
        </div>
        <button onClick={onClose} className="text-text-secondary hover:text-text-primary transition-colors">✕</button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-6 bg-surface">
        
        <div className="flex items-center justify-between p-3 rounded bg-surface-raised border border-border-visible">
          <span className="text-[11px] font-mono uppercase tracking-widest text-text-primary flex items-center gap-2"><Layers size={14} /> DICOM Overlay</span>
          <button 
            onClick={() => setShowDicom(!showDicom)}
            className={clsx("p-1 rounded transition-colors", showDicom ? "text-text-display" : "text-text-secondary hover:text-text-primary")}
          >
            <Eye size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-4 border-t border-border pt-4">
          <h4 className="text-[11px] font-mono uppercase tracking-widest text-text-secondary flex items-center gap-2"><Settings size={14} /> Guide Parameters</h4>
          
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[11px] font-mono uppercase tracking-widest text-text-primary">
              <span>Guide Thickness</span>
              <span>{thickness.toFixed(1)} mm</span>
            </div>
            <input 
              type="range" 
              min="1.0" max="4.0" step="0.1"
              value={thickness}
              onChange={(e) => setThickness(parseFloat(e.target.value))}
              className="w-full accent-text-display"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[11px] font-mono uppercase tracking-widest text-text-primary">
              <span>Tooth Offset (Gap)</span>
              <span>{offset.toFixed(2)} mm</span>
            </div>
            <input 
              type="range" 
              min="0.0" max="0.5" step="0.01"
              value={offset}
              onChange={(e) => setOffset(parseFloat(e.target.value))}
              className="w-full accent-text-display"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[11px] font-mono uppercase tracking-widest text-text-primary">
              <span>Sleeve Hole Diameter</span>
              <span>{sleeveDiameter.toFixed(1)} mm</span>
            </div>
            <input 
              type="range" 
              min="3.0" max="8.0" step="0.1"
              value={sleeveDiameter}
              onChange={(e) => setSleeveDiameter(parseFloat(e.target.value))}
              className="w-full accent-text-display"
            />
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-2">
          <button 
            onClick={handleGenerateGuide}
            className="w-full py-3 bg-surface-raised border border-border-visible text-text-primary font-mono text-xs uppercase tracking-widest font-bold rounded hover:bg-surface transition-colors flex items-center justify-center gap-2"
          >
            <Check size={16} /> Generate Guide
          </button>
          <button 
            onClick={handleExportGuide}
            className="w-full py-3 bg-text-display text-black font-mono text-xs uppercase tracking-widest font-bold rounded hover:bg-white transition-colors flex items-center justify-center gap-2"
          >
            <Download size={16} /> Export STL
          </button>
        </div>
      </div>
    </motion.div>
  );
};
