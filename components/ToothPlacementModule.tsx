import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Wand2, HelpCircle, Undo, Redo, ArrowLeft, ArrowRight,
  Move, RefreshCw, Maximize2, Scissors, Eye, MousePointerClick,
  ChevronUp, CheckSquare, Square
} from 'lucide-react';
import clsx from 'clsx';
import { ThemeMode } from '../types';

interface ToothPlacementModuleProps {
  themeMode: ThemeMode;
  onClose?: () => void;
}

type TabType = 'SIMPLE' | 'ADVANCED' | 'CHAIN';

export const ToothPlacementModule: React.FC<ToothPlacementModuleProps> = ({ themeMode, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabType>('ADVANCED');
  const [simpleMode, setSimpleMode] = useState<'move' | 'rotate' | 'scale'>('move');
  const [advancedMode, setAdvancedMode] = useState<'move' | 'view' | 'adapt' | 'shrink'>('move');
  const [chainMode, setChainMode] = useState<'chain' | 'single' | 'tube'>('chain');
  
  const [abrasionRegion, setAbrasionRegion] = useState<'anterior' | 'posterior'>('anterior');
  const [abrasionValue, setAbrasionValue] = useState(50);

  const [chainSettings, setChainSettings] = useState({
    scalable: true,
    keepInContact: true,
    showControls: true,
    instantMorphing: true
  });

  const toggleSetting = (key: keyof typeof chainSettings) => {
    setChainSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const isDark = themeMode === 'dark';
  const panelBg = isDark ? 'bg-surface/95 text-text-primary' : 'bg-white/95 text-slate-800';
  const headerBg = isDark ? 'bg-indigo-900/80 text-white' : 'bg-indigo-700 text-white';
  const tabBgActive = isDark ? 'bg-surface text-white border-b-2 border-white' : 'bg-white text-indigo-900 border-b-2 border-indigo-700 font-bold';
  const tabBgInactive = isDark ? 'text-slate-400 hover:text-white' : 'text-indigo-200 hover:text-white';
  const cardBg = isDark ? 'bg-surface-raised border-border' : 'bg-slate-50 border-slate-200 shadow-sm';
  const btnActive = isDark ? 'bg-indigo-500/20 text-orange-400' : 'bg-orange-50 text-orange-600';
  const btnInactive = isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-surface-raised' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100';

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={clsx(
        "fixed left-4 top-24 w-80 rounded-xl border flex flex-col overflow-hidden shadow-2xl z-50",
        panelBg,
        isDark ? "border-border" : "border-slate-200"
      )}
    >
      {/* Header */}
      <div className={clsx("p-4 flex items-center justify-between", headerBg)}>
        <div className="flex items-center gap-2">
          <Wand2 size={20} />
          <h2 className="font-semibold text-lg">Tooth Model Placement</h2>
        </div>
        <button className="p-1 hover:bg-white/20 rounded-full transition-colors">
          <HelpCircle size={18} />
        </button>
      </div>

      {/* Tabs */}
      <div className={clsx("flex px-4 pt-2", headerBg)}>
        {(['SIMPLE', 'ADVANCED', 'CHAIN'] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              "px-3 py-2 text-sm transition-all relative top-[2px]",
              activeTab === tab ? tabBgActive : tabBgInactive
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* SIMPLE TAB */}
        {activeTab === 'SIMPLE' && (
          <div className={clsx("p-3 rounded-lg border flex justify-around", cardBg)}>
            <button 
              onClick={() => setSimpleMode('move')}
              className={clsx("flex flex-col items-center gap-2 p-2 rounded-lg flex-1", simpleMode === 'move' ? btnActive : btnInactive)}
            >
              <Move size={24} />
              <span className="text-xs font-medium">Move</span>
            </button>
            <button 
              onClick={() => setSimpleMode('rotate')}
              className={clsx("flex flex-col items-center gap-2 p-2 rounded-lg flex-1", simpleMode === 'rotate' ? btnActive : btnInactive)}
            >
              <RefreshCw size={24} />
              <span className="text-xs font-medium">Rotate</span>
            </button>
            <button 
              onClick={() => setSimpleMode('scale')}
              className={clsx("flex flex-col items-center gap-2 p-2 rounded-lg flex-1", simpleMode === 'scale' ? btnActive : btnInactive)}
            >
              <Maximize2 size={24} />
              <span className="text-xs font-medium">Scale</span>
            </button>
          </div>
        )}

        {/* ADVANCED TAB */}
        {activeTab === 'ADVANCED' && (
          <>
            {/* Top Toolbar */}
            <div className="flex justify-around mb-2">
              <button onClick={() => setAdvancedMode('move')} className={clsx("p-2 rounded-lg", advancedMode === 'move' ? btnActive : btnInactive)}>
                <Move size={24} />
              </button>
              <button onClick={() => setAdvancedMode('view')} className={clsx("p-2 rounded-lg", advancedMode === 'view' ? btnActive : btnInactive)}>
                <Eye size={24} />
              </button>
              <button onClick={() => setAdvancedMode('adapt')} className={clsx("p-2 rounded-lg", advancedMode === 'adapt' ? btnActive : btnInactive)}>
                <MousePointerClick size={24} />
              </button>
              <button onClick={() => setAdvancedMode('shrink')} className={clsx("p-2 rounded-lg", advancedMode === 'shrink' ? btnActive : btnInactive)}>
                <Maximize2 size={24} className="rotate-45" />
              </button>
            </div>

            {/* Symmetry Section */}
            <div className={clsx("rounded-lg border p-3", cardBg)}>
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm">Symmetry</span>
                <ChevronUp size={16} />
              </div>
              <div className="flex justify-around">
                <div className="flex flex-col items-center gap-1 cursor-pointer">
                  <div className="w-10 h-10 bg-indigo-900/20 text-indigo-500 rounded-full flex items-center justify-center">
                    <RefreshCw size={20} className="rotate-45" />
                  </div>
                  <span className="text-xs font-medium text-center text-indigo-500">Anterior symmetry</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer">
                  <div className="w-10 h-10 bg-indigo-900/20 text-indigo-500 rounded-full flex items-center justify-center">
                    <Move size={20} />
                  </div>
                  <span className="text-xs font-medium text-center text-indigo-500">1-to-1 Mirroring</span>
                </div>
              </div>
            </div>

            {/* Upper Jaw Section */}
            <div className={clsx("rounded-lg border p-3", cardBg)}>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Upper jaw</span>
                <button className="text-xs text-orange-500 font-medium">Apply to all</button>
              </div>
              <div className="flex gap-4 items-center justify-around">
                <button className="p-3 bg-indigo-900/10 text-indigo-500 rounded-lg hover:bg-indigo-900/20 transition-colors">
                  <Scissors size={24} />
                </button>
                <button className="p-3 bg-indigo-900/10 text-indigo-500 rounded-lg hover:bg-indigo-900/20 transition-colors">
                  <ArrowLeft size={24} className="rotate-90" />
                </button>
                <button className="p-3 bg-indigo-900/10 text-indigo-500 rounded-lg hover:bg-indigo-900/20 transition-colors">
                  <Maximize2 size={24} />
                </button>
              </div>
            </div>

            {/* Abrasion Section */}
            <div className={clsx("rounded-lg border p-3", cardBg)}>
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm mr-2">Abrasion</span>
                <div className="flex rounded bg-surface border border-border p-0.5 w-full">
                  <button 
                    onClick={() => setAbrasionRegion('anterior')}
                    className={clsx("flex-1 text-xs py-1 rounded text-center transition-colors", abrasionRegion === 'anterior' ? "bg-orange-400 text-white" : "text-text-secondary hover:text-text-primary")}
                  >
                    Anterior
                  </button>
                  <button 
                    onClick={() => setAbrasionRegion('posterior')}
                    className={clsx("flex-1 text-xs py-1 rounded text-center transition-colors", abrasionRegion === 'posterior' ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200" : "text-text-secondary hover:text-text-primary")}
                  >
                    Posterior
                  </button>
                </div>
              </div>
              
              <div className="px-2">
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={abrasionValue}
                  onChange={(e) => setAbrasionValue(parseInt(e.target.value))}
                  className="w-full h-1 bg-orange-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <div className="flex justify-between text-[10px] text-text-secondary mt-1">
                  <span>Pointed</span>
                  <span>Flat</span>
                </div>
              </div>
            </div>
          </>
        )}

        {/* CHAIN TAB */}
        {activeTab === 'CHAIN' && (
          <>
            <div className={clsx("p-3 rounded-lg border flex justify-around mb-4", cardBg)}>
              <button onClick={() => setChainMode('chain')} className={clsx("flex flex-col items-center gap-1 p-2 rounded-lg flex-1", chainMode === 'chain' ? btnActive : btnInactive)}>
                <RefreshCw size={24} />
                <span className="text-xs font-medium">Chain</span>
              </button>
              <button onClick={() => setChainMode('single')} className={clsx("flex flex-col items-center gap-1 p-2 rounded-lg flex-1", chainMode === 'single' ? btnActive : btnInactive)}>
                <Move size={24} />
                <span className="text-xs font-medium">Single</span>
              </button>
              <button onClick={() => setChainMode('tube')} className={clsx("flex flex-col items-center gap-1 p-2 rounded-lg flex-1", chainMode === 'tube' ? btnActive : btnInactive)}>
                <MousePointerClick size={24} />
                <span className="text-xs font-medium">Tube</span>
              </button>
            </div>

            <div className={clsx("rounded-lg border p-4 space-y-4", cardBg)}>
              <div className="flex justify-around border-b border-border pb-4">
                 <div className="flex flex-col items-center gap-1 cursor-pointer">
                  <div className="w-12 h-12 bg-indigo-900/10 text-indigo-500 rounded-full flex items-center justify-center">
                    <RefreshCw size={24} className="rotate-45" />
                  </div>
                  <span className="text-xs font-medium text-center text-indigo-500">Symmetry</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer">
                  <div className="w-12 h-12 bg-indigo-900/10 text-indigo-500 rounded-full flex items-center justify-center">
                    <RefreshCw size={24} />
                  </div>
                  <span className="text-xs font-medium text-center text-indigo-500">Reset</span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  { id: 'scalable', label: 'Teeth scalable' },
                  { id: 'keepInContact', label: 'Keep in contact' },
                  { id: 'showControls', label: 'Show chain controls' },
                  { id: 'instantMorphing', label: 'Instant Anatomic Morphing' },
                ].map((item) => (
                  <div key={item.id} className="flex items-center gap-3 cursor-pointer" onClick={() => toggleSetting(item.id as keyof typeof chainSettings)}>
                    <div className="text-indigo-600 dark:text-indigo-400">
                      {chainSettings[item.id as keyof typeof chainSettings] ? <CheckSquare size={20} /> : <Square size={20} />}
                    </div>
                    <span className="text-sm">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer Actions */}
      <div className={clsx("p-4 border-t", isDark ? "border-border bg-surface" : "border-slate-200 bg-white")}>
        <div className="flex justify-between mb-4 px-2">
          <button className="flex items-center gap-2 text-indigo-700 font-bold text-sm hover:text-indigo-500 transition-colors dark:text-indigo-400 dark:hover:text-indigo-300">
            <Undo size={16} /> UNDO
          </button>
          <button className="flex items-center gap-2 text-indigo-700 font-bold text-sm hover:text-indigo-500 transition-colors dark:text-indigo-400 dark:hover:text-indigo-300">
            REDO <Redo size={16} />
          </button>
        </div>
        
        <div className="flex justify-between items-center">
          <button className="text-indigo-800 font-bold text-sm flex items-center gap-1 hover:text-indigo-600 transition-colors dark:text-indigo-300 dark:hover:text-indigo-100">
            <ArrowLeft size={16} /> BACK
          </button>
          <button className="bg-indigo-800 hover:bg-indigo-900 text-white px-6 py-2 rounded font-bold text-sm flex items-center gap-2 transition-colors dark:bg-indigo-600 dark:hover:bg-indigo-500">
            NEXT <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
