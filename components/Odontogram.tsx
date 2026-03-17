import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

type Surface = 'top' | 'right' | 'bottom' | 'left' | 'center';

interface ToothProps {
  number: number;
  states: Record<Surface, string>;
  onSurfaceClick: (toothNumber: number, surface: Surface) => void;
}

const Tooth: React.FC<ToothProps> = ({ number, states, onSurfaceClick }) => {
  return (
    <div className="flex flex-col items-center m-0.5">
      <span className="text-[10px] font-bold mb-1 text-gray-600 dark:text-gray-400">{number}</span>
      <svg viewBox="0 0 100 100" className="w-8 h-8 sm:w-10 sm:h-10 cursor-pointer drop-shadow-sm">
        {/* Top */}
        <path 
          d="M 18.18 18.18 A 45 45 0 0 1 81.82 18.18 L 64.14 35.86 A 20 20 0 0 0 35.86 35.86 Z" 
          fill={states.top || 'transparent'} 
          stroke="currentColor" 
          strokeWidth="3"
          onClick={() => onSurfaceClick(number, 'top')}
          className="hover:opacity-70 transition-opacity text-gray-400 dark:text-gray-500"
        />
        {/* Right */}
        <path 
          d="M 81.82 18.18 A 45 45 0 0 1 81.82 81.82 L 64.14 64.14 A 20 20 0 0 0 64.14 35.86 Z" 
          fill={states.right || 'transparent'} 
          stroke="currentColor" 
          strokeWidth="3"
          onClick={() => onSurfaceClick(number, 'right')}
          className="hover:opacity-70 transition-opacity text-gray-400 dark:text-gray-500"
        />
        {/* Bottom */}
        <path 
          d="M 81.82 81.82 A 45 45 0 0 1 18.18 81.82 L 35.86 64.14 A 20 20 0 0 0 64.14 64.14 Z" 
          fill={states.bottom || 'transparent'} 
          stroke="currentColor" 
          strokeWidth="3"
          onClick={() => onSurfaceClick(number, 'bottom')}
          className="hover:opacity-70 transition-opacity text-gray-400 dark:text-gray-500"
        />
        {/* Left */}
        <path 
          d="M 18.18 81.82 A 45 45 0 0 1 18.18 18.18 L 35.86 35.86 A 20 20 0 0 0 35.86 64.14 Z" 
          fill={states.left || 'transparent'} 
          stroke="currentColor" 
          strokeWidth="3"
          onClick={() => onSurfaceClick(number, 'left')}
          className="hover:opacity-70 transition-opacity text-gray-400 dark:text-gray-500"
        />
        {/* Center */}
        <circle 
          cx="50" cy="50" r="20" 
          fill={states.center || 'transparent'} 
          stroke="currentColor" 
          strokeWidth="3"
          onClick={() => onSurfaceClick(number, 'center')}
          className="hover:opacity-70 transition-opacity text-gray-400 dark:text-gray-500"
        />
      </svg>
    </div>
  );
};

const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
const LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

export const Odontogram = ({ onClose }: { onClose?: () => void }) => {
  const [toothStates, setToothStates] = useState<Record<number, Record<Surface, string>>>({});
  const [selectedColor, setSelectedColor] = useState<string>('#ef4444'); // Default red

  const handleSurfaceClick = (number: number, surface: Surface) => {
    setToothStates(prev => ({
      ...prev,
      [number]: {
        ...(prev[number] || {}),
        [surface]: prev[number]?.[surface] === selectedColor ? 'transparent' : selectedColor
      }
    }));
  };

  const renderArch = (right: number[], left: number[]) => (
    <div className="flex justify-center gap-2 sm:gap-4 mb-8">
      <div className="flex gap-0.5 sm:gap-1">
        {right.map(num => (
          <Tooth 
            key={num} 
            number={num} 
            states={toothStates[num] || {}} 
            onSurfaceClick={handleSurfaceClick} 
          />
        ))}
      </div>
      <div className="w-2 sm:w-4 border-l-2 border-gray-300 dark:border-gray-600"></div>
      <div className="flex gap-0.5 sm:gap-1">
        {left.map(num => (
          <Tooth 
            key={num} 
            number={num} 
            states={toothStates[num] || {}} 
            onSurfaceClick={handleSurfaceClick} 
          />
        ))}
      </div>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className="absolute inset-4 md:inset-10 z-[100] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden"
    >
      <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-800">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">Digital Odontogram</h2>
        {onClose && (
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors text-gray-500 dark:text-gray-400">
            <X size={20} />
          </button>
        )}
      </div>
      
      <div className="p-4 bg-gray-50 dark:bg-gray-800/50 flex flex-wrap justify-center gap-2 sm:gap-4 border-b border-gray-200 dark:border-gray-800">
        <button 
          onClick={() => setSelectedColor('#ef4444')} 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${selectedColor === '#ef4444' ? 'bg-red-500 text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <div className="w-3 h-3 rounded-full bg-red-500"></div> Caries
        </button>
        <button 
          onClick={() => setSelectedColor('#3b82f6')} 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${selectedColor === '#3b82f6' ? 'bg-blue-500 text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <div className="w-3 h-3 rounded-full bg-blue-500"></div> Restoration
        </button>
        <button 
          onClick={() => setSelectedColor('#22c55e')} 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${selectedColor === '#22c55e' ? 'bg-green-500 text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <div className="w-3 h-3 rounded-full bg-green-500"></div> Extracted
        </button>
        <button 
          onClick={() => setSelectedColor('#f59e0b')} 
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${selectedColor === '#f59e0b' ? 'bg-amber-500 text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          <div className="w-3 h-3 rounded-full bg-amber-500"></div> Crown
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center justify-start sm:justify-center bg-gray-100/50 dark:bg-gray-900/50">
        <div className="bg-white dark:bg-gray-800 p-6 sm:p-10 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 max-w-full overflow-x-auto">
          <div className="min-w-[700px]">
            {renderArch(UPPER_RIGHT, UPPER_LEFT)}
            {renderArch(LOWER_RIGHT, LOWER_LEFT)}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
