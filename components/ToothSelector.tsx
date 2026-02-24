import React from 'react';
import clsx from 'clsx';
import { ThemeMode } from '../types';

interface ToothProps {
  number: number;
  isSelected: boolean;
  onToggle: (num: number) => void;
  isUpper: boolean;
}

const Tooth: React.FC<ToothProps> = ({ number, isSelected, onToggle, isUpper }) => {
  // ISO 3950 (FDI) Notation logic could go here, currently using Universal 1-32 for simplicity in rendering logic
  return (
    <div 
      onClick={() => onToggle(number)}
      className={clsx(
        "flex flex-col items-center cursor-pointer group transition-all duration-300",
        isUpper ? "justify-end" : "justify-start"
      )}
    >
      <div className={clsx(
        "w-8 h-10 rounded-lg border-2 transition-all duration-300 relative overflow-hidden shadow-lg",
        isSelected 
          ? "bg-[#FA93FA] border-[#FA93FA] shadow-[0_0_15px_rgba(250,147,250,0.5)] scale-110" 
          : "bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10"
      )}>
        {/* Anatomical stylized hint */}
        <div className={clsx(
            "absolute inset-x-1 h-1 bg-black/10 rounded-full",
            isUpper ? "bottom-1" : "top-1"
        )} />
      </div>
      <span className={clsx(
        "text-[10px] font-mono mt-1 font-bold",
        isSelected ? "text-[#FA93FA]" : "text-gray-500"
      )}>
        {number}
      </span>
    </div>
  );
};

interface ToothSelectorProps {
  selectedTeeth: number[];
  onSelectionChange: (teeth: number[]) => void;
  themeMode: ThemeMode;
}

export const ToothSelector: React.FC<ToothSelectorProps> = ({ selectedTeeth, onSelectionChange, themeMode }) => {
  
  const toggleTooth = (num: number) => {
    if (selectedTeeth.includes(num)) {
      onSelectionChange(selectedTeeth.filter(t => t !== num));
    } else {
      onSelectionChange([...selectedTeeth, num]);
    }
  };

  // Standard Universal Numbering System (1-32)
  // Upper Right (1-8), Upper Left (9-16)
  // Lower Left (17-24), Lower Right (25-32)
  const upperTeeth = Array.from({ length: 16 }, (_, i) => i + 1); // 1-16
  const lowerTeeth = Array.from({ length: 16 }, (_, i) => 32 - i); // 32-17 (Reversed for visual display)

  return (
    <div className={clsx(
        "p-4 rounded-xl border select-none",
        themeMode === 'dark' ? "bg-black/20 border-white/10" : "bg-white/50 border-gray-200"
    )}>
      <div className="flex justify-between items-center mb-4">
        <h4 className={clsx("text-[10px] font-bold uppercase", themeMode === 'dark' ? "text-gray-400" : "text-gray-500")}>
            Odontogram (Universal)
        </h4>
        <span className="text-[10px] text-[#FA93FA] font-mono">{selectedTeeth.length} Selected</span>
      </div>

      {/* Upper Arch */}
      <div className="flex justify-center gap-1 mb-2 pb-4 border-b border-dashed border-white/10">
        {upperTeeth.map(num => (
            <Tooth 
                key={num} 
                number={num} 
                isSelected={selectedTeeth.includes(num)} 
                onToggle={toggleTooth} 
                isUpper={true} 
            />
        ))}
      </div>

      {/* Lower Arch */}
      <div className="flex justify-center gap-1 mt-2">
        {lowerTeeth.map(num => (
            <Tooth 
                key={num} 
                number={num} 
                isSelected={selectedTeeth.includes(num)} 
                onToggle={toggleTooth} 
                isUpper={false} 
            />
        ))}
      </div>
      
      {/* Actions */}
      <div className="flex gap-2 mt-4">
         <button 
            onClick={() => onSelectionChange([])}
            className={clsx(
                "flex-1 py-1 text-[10px] rounded border transition-colors",
                themeMode === 'dark' ? "border-white/10 hover:bg-white/5 text-gray-400" : "border-gray-300 hover:bg-gray-100 text-gray-600"
            )}
         >
            Clear Selection
         </button>
         <button 
             onClick={() => onSelectionChange([...upperTeeth, ...lowerTeeth])}
             className={clsx(
                "flex-1 py-1 text-[10px] rounded border transition-colors",
                themeMode === 'dark' ? "border-white/10 hover:bg-white/5 text-gray-400" : "border-gray-300 hover:bg-gray-100 text-gray-600"
            )}
         >
            Select All
         </button>
      </div>
    </div>
  );
};