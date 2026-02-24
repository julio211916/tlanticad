import React, { useEffect, useState, useRef } from 'react';
import { FileData, ThemeMode } from '../types';
import { ChevronUp, ChevronDown, Play, Pause } from 'lucide-react';
import clsx from 'clsx';

interface DicomControlsProps {
  file: FileData;
  onUpdate: (id: string, updates: Partial<FileData>) => void;
  themeMode: ThemeMode;
}

export const DicomControls: React.FC<DicomControlsProps> = ({ file, onUpdate, themeMode }) => {
  const [playing, setPlaying] = useState(false);
  const playInterval = useRef<NodeJS.Timeout | null>(null);

  const totalSlices = file.buffers?.length || 1;
  const currentIndex = file.sliceIndex || 0;

  const fileRef = useRef(file);
  fileRef.current = file;

  useEffect(() => {
    if (playing) {
      playInterval.current = setInterval(() => {
        const currentFile = fileRef.current;
        const total = currentFile.buffers?.length || 1;
        const nextIndex = ((currentFile.sliceIndex || 0) + 1) % total;
        
        onUpdate(currentFile.id, {
          sliceIndex: nextIndex
        });
      }, 100); // 10 FPS
    } else {
      if (playInterval.current) clearInterval(playInterval.current);
    }
    return () => {
      if (playInterval.current) clearInterval(playInterval.current);
    };
  }, [playing, onUpdate]); // Removed file.sliceIndex and totalSlices dependencies

  const handleSliceChange = (delta: number) => {
    const newIndex = Math.min(Math.max(currentIndex + delta, 0), totalSlices - 1);
    onUpdate(file.id, { sliceIndex: newIndex });
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate(file.id, { sliceIndex: parseInt(e.target.value) });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    // Scroll Down (positive delta) -> Next Slice (+1)
    // Scroll Up (negative delta) -> Previous Slice (-1)
    const delta = e.deltaY > 0 ? 1 : -1;
    handleSliceChange(delta);
  };

  if (totalSlices <= 1) return null;

  return (
    <div 
      onWheel={handleWheel}
      className={clsx(
      "absolute left-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-4 p-4 rounded-2xl backdrop-blur-xl border shadow-2xl z-50 transition-colors duration-300",
      themeMode === 'dark' ? "bg-black/60 border-white/10 text-white" : "bg-white/60 border-black/10 text-black"
    )}>
      <div className="flex flex-col items-center gap-1">
        <span className="text-[10px] font-bold uppercase tracking-wider opacity-50">Slice</span>
        <span className="text-xl font-mono font-bold text-[#FA93FA]">
          {currentIndex + 1}<span className="text-xs opacity-50 text-gray-400">/{totalSlices}</span>
        </span>
      </div>
      
      <button 
        onClick={() => handleSliceChange(1)}
        className={clsx(
          "p-2 rounded-full transition-colors",
          themeMode === 'dark' ? "hover:bg-white/10 active:bg-white/20" : "hover:bg-black/5 active:bg-black/10"
        )}
      >
        <ChevronUp size={20} />
      </button>

      <div className="h-64 w-8 flex items-center justify-center relative py-2">
        {/* Track Background */}
        <div className={clsx("absolute w-1 h-full rounded-full", themeMode === 'dark' ? "bg-white/10" : "bg-black/10")} />
        
        {/* Fill based on progress */}
        <div 
            className="absolute w-1 bg-[#FA93FA] rounded-full bottom-2 transition-all duration-75"
            style={{ height: `${(currentIndex / (totalSlices - 1)) * 100}%`, maxHeight: '100%' }}
        />

        <input 
          type="range" 
          min="0" 
          max={totalSlices - 1} 
          value={currentIndex} 
          onChange={handleSliderChange}
          className="absolute w-64 h-8 -rotate-90 appearance-none bg-transparent cursor-pointer z-10 opacity-0"
        />
        
        {/* Custom Thumb Indicator */}
        <div 
            className="absolute w-4 h-4 bg-[#FA93FA] rounded-full shadow-lg border-2 border-white pointer-events-none transition-all duration-75"
            style={{ bottom: `calc(${(currentIndex / (totalSlices - 1)) * 100}% - 8px)` }}
        />
      </div>

      <button 
        onClick={() => handleSliceChange(-1)}
        className={clsx(
          "p-2 rounded-full transition-colors",
          themeMode === 'dark' ? "hover:bg-white/10 active:bg-white/20" : "hover:bg-black/5 active:bg-black/10"
        )}
      >
        <ChevronDown size={20} />
      </button>

      <div className={clsx("w-full h-px my-1", themeMode === 'dark' ? "bg-white/10" : "bg-black/10")} />

      <div className="flex flex-col gap-2">
        <button 
            onClick={() => setPlaying(!playing)}
            className={clsx(
            "p-3 rounded-xl transition-all shadow-lg flex items-center justify-center",
            playing ? "bg-[#FA93FA] text-black shadow-[#FA93FA]/20" : themeMode === 'dark' ? "bg-white/5 hover:bg-white/10 text-white" : "bg-black/5 hover:bg-black/10 text-black"
            )}
        >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        </button>
      </div>
    </div>
  );
};
