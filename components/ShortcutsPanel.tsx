import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Command, MousePointer2 } from 'lucide-react';
import clsx from 'clsx';
import { ThemeMode } from '../types';

interface ShortcutsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  themeMode: ThemeMode;
}

export const ShortcutsPanel: React.FC<ShortcutsPanelProps> = ({ isOpen, onClose, themeMode }) => {
  const panelClass = themeMode === 'dark' ? "bg-[#1e1e24] text-white border-white/10" : "bg-white text-gray-900 border-gray-200";
  const headerClass = "bg-[#4a3b59] text-white"; // Purple header style from image
  const keyClass = "inline-flex items-center justify-center min-w-[24px] px-1.5 h-6 rounded bg-white/10 border border-white/20 text-[10px] font-bold font-mono uppercase mx-0.5";
  
  const groups = [
    { key: 'A', label: 'Antagonist' },
    { key: 'S', label: 'Scan Body' },
    { key: 'G', label: 'Gingiva' },
    { key: 'E', label: 'Enamel/Physio' },
    { key: 'C', label: 'Connectors' },
    { key: 'W', label: 'Waxup' },
    { key: 'P', label: 'Pre-op' },
    { key: 'V', label: 'Virtual Gingiva' },
    { key: 'T', label: 'Telescopes' },
    { key: 'O', label: 'Other' },
    { key: 'X', label: 'Upper Jaw (Maxilla)' },
    { key: 'N', label: 'Lower Jaw (Mandible)' },
    { key: 'D', label: 'DICOM' },
    { key: 'M', label: 'Merged Parts' }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={clsx("relative w-[900px] max-w-[95vw] h-[600px] rounded-lg shadow-2xl border pointer-events-auto flex flex-col overflow-hidden", panelClass)}
          >
            {/* Header */}
            <div className={clsx("px-6 py-4 flex justify-between items-center", headerClass)}>
              <h2 className="text-xl font-bold tracking-wide">Hotkeys / Reference</h2>
              <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors" title="Close"><X size={20} /></button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#2d2833] text-gray-200">
              
              {/* Top Interactions */}
              <div className="col-span-full grid grid-cols-2 gap-4 bg-[#3d3447] p-4 rounded-lg border border-white/5">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                     <span className={keyClass}>CTRL</span>
                     <span>+</span>
                     <MousePointer2 size={14} />
                  </div>
                  <span className="text-sm">Hide object under cursor</span>
                </div>
                
                <div className="flex items-center gap-3">
                   <div className="flex items-center gap-1">
                     <span className={keyClass}>SHIFT</span>
                     <span>+</span>
                     <MousePointer2 size={14} />
                   </div>
                   <span className="text-sm">Toggle transparency</span>
                </div>

                <div className="flex items-center gap-3">
                   <div className="flex items-center gap-1">
                     <span className={keyClass}>CTRL</span>
                     <span>+</span>
                     <span className={keyClass}>Z</span>
                   </div>
                   <span className="text-sm">Undo Action</span>
                </div>

                 <div className="flex items-center gap-3">
                   <div className="flex items-center gap-1">
                     <span className={keyClass}>CTRL</span>
                     <span>+</span>
                     <span className={keyClass}>S</span>
                   </div>
                   <span className="text-sm">Save Scene</span>
                </div>
              </div>

              {/* Group Selector */}
              <div className="bg-[#3d3447] p-4 rounded-lg border border-white/5">
                <h3 className="text-[#fa93fa] text-xs font-bold uppercase mb-4 flex items-center gap-2">
                   <span className="w-2 h-2 rounded-full bg-[#fa93fa]" /> Show/Hide Groups
                </h3>
                <div className="grid grid-cols-2 gap-2">
                   {groups.map(g => (
                      <div key={g.key} className="flex items-center gap-2">
                         <span className={clsx(keyClass, "bg-[#fa93fa]/20 border-[#fa93fa]/40 text-[#fa93fa]")}>{g.key}</span>
                         <span className="text-xs text-gray-300">{g.label}</span>
                      </div>
                   ))}
                </div>
              </div>

              {/* Tools & Sculpting */}
              <div className="space-y-4">
                 <div className="bg-[#3d3447] p-4 rounded-lg border border-white/5">
                    <h3 className="text-[#fa93fa] text-xs font-bold uppercase mb-4 flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full bg-[#c967e8]" /> Tools
                    </h3>
                    <div className="space-y-2">
                        <div className="flex justify-between items-center border-b border-white/5 pb-1">
                           <span className="text-xs">Distance Tool</span>
                           <div className="flex gap-1"><span className={keyClass}>CTRL</span><span className={keyClass}>D</span></div>
                        </div>
                        <div className="flex justify-between items-center border-b border-white/5 pb-1">
                           <span className="text-xs">Measure Tool</span>
                           <div className="flex gap-1"><span className={keyClass}>CTRL</span><span className={keyClass}>R</span></div>
                        </div>
                        <div className="flex justify-between items-center border-b border-white/5 pb-1">
                           <span className="text-xs">Section Plane</span>
                           <div className="flex gap-1"><span className={keyClass}>CTRL</span><span className={keyClass}>P</span></div>
                        </div>
                    </div>
                 </div>

                 <div className="bg-[#3d3447] p-4 rounded-lg border border-white/5">
                    <h3 className="text-[#fa93fa] text-xs font-bold uppercase mb-4 flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full bg-orange-400" /> Free Forming
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                        {[1,2,3,4,5,6].map(n => (
                           <div key={n} className="flex items-center gap-2 bg-black/20 p-1 rounded">
                              <span className={keyClass}>{n}</span>
                              <span className="text-[10px] text-gray-400">Mode {n}</span>
                           </div>
                        ))}
                    </div>
                 </div>
              </div>

            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};