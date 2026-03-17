import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { THEME, Language } from '../types';
import { TRANSLATIONS } from '../utils/translations';
import { 
  FilePlus, FolderOpen, Save, Copy, Edit2, Maximize2, 
  Settings, User, Box, BrainCircuit, Printer, Share2, 
  ScanLine, Layers, Activity, ChevronDown
} from 'lucide-react';
import clsx from 'clsx';

interface Props {
  onEnter: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const TlantiDB: React.FC<Props> = ({ onEnter, language, setLanguage }) => {
  const t = TRANSLATIONS[language];
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  const [antagonistTeeth, setAntagonistTeeth] = useState<number[]>([]);

  const toggleTooth = (tooth: number, type: 'primary' | 'antagonist' = 'primary') => {
    if (type === 'primary') {
      setSelectedTeeth(prev => 
        prev.includes(tooth) ? prev.filter(t => t !== tooth) : [...prev, tooth]
      );
      setAntagonistTeeth(prev => prev.filter(t => t !== tooth));
    } else {
      setAntagonistTeeth(prev => 
        prev.includes(tooth) ? prev.filter(t => t !== tooth) : [...prev, tooth]
      );
      setSelectedTeeth(prev => prev.filter(t => t !== tooth));
    }
  };

  const renderTooth = (num: number, x: number, y: number) => {
    const isSelected = selectedTeeth.includes(num);
    const isAntagonist = antagonistTeeth.includes(num);
    
    return (
      <div 
        key={num}
        onClick={(e) => {
          if (e.shiftKey) {
            toggleTooth(num, 'antagonist');
          } else {
            toggleTooth(num, 'primary');
          }
        }}
        className={clsx(
          "absolute flex items-center justify-center w-10 h-10 rounded-full border-2 cursor-pointer transition-all duration-200",
          isSelected ? "bg-teal-600/80 border-teal-400 text-white shadow-[0_0_15px_rgba(20,184,166,0.5)]" : 
          isAntagonist ? "bg-orange-600/80 border-orange-400 text-white shadow-[0_0_15px_rgba(234,88,12,0.5)]" :
          "bg-white/5 border-white/20 text-gray-300 hover:border-white/50 hover:bg-white/10"
        )}
        style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
      >
        <span className="text-sm font-medium">{num}</span>
      </div>
    );
  };

  // Generate arch positions
  const generateArch = (start: number, end: number, isTop: boolean) => {
    const teeth = [];
    const count = Math.abs(end - start) + 1;
    const radiusX = 40;
    const radiusY = 45;
    const centerY = isTop ? 45 : 55;
    
    for (let i = 0; i < count; i++) {
      const num = start <= end ? start + i : start - i;
      // Angle from 0 to PI
      const t = i / (count - 1);
      const angle = Math.PI + (t * Math.PI); // Top arch
      
      let x = 50 + Math.cos(angle) * radiusX;
      let y = centerY + Math.sin(angle) * (isTop ? radiusY : -radiusY);
      
      teeth.push(renderTooth(num, x, y));
    }
    return teeth;
  };

  return (
    <div className="w-full h-screen bg-[#1E1E1E] text-gray-200 flex overflow-hidden font-sans">
      
      {/* LEFT PANEL: Project Details */}
      <div className="w-[380px] flex flex-col border-r border-white/10 bg-[#252526] p-4 gap-4 overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-light text-white">{t.project}</h1>
          <div className="flex gap-1">
            <button className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors" title={t.new}><FilePlus size={16} /></button>
            <button className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors" title={t.load}><FolderOpen size={16} /></button>
            <button className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors" title={t.save}><Save size={16} /></button>
            <button className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors" title={t.duplicate}><Copy size={16} /></button>
          </div>
        </div>

        <div className="text-xs text-orange-400 mb-2">Seleccione la próxima acción en la barra de herramientas de la derecha</div>

        {/* Form Fields */}
        <div className="flex flex-col gap-3 bg-black/20 p-3 rounded-lg border border-white/5">
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-[10px] uppercase text-gray-500 flex items-center gap-1 mb-1"><User size={10} /> {t.client}</label>
              <div className="flex items-center bg-[#333] rounded border border-white/10 px-2 py-1.5">
                <span className="text-sm flex-1">DEMO CASE</span>
                <ChevronDown size={14} className="text-gray-500" />
              </div>
            </div>
            <div className="w-20">
              <label className="text-[10px] uppercase text-gray-500 mb-1 block">ID</label>
              <div className="flex items-center bg-[#333] rounded border border-white/10 px-2 py-1.5">
                <span className="text-sm flex-1">99999</span>
                <ChevronDown size={14} className="text-gray-500" />
              </div>
            </div>
            <button className="mt-5 p-1.5 text-gray-400 hover:text-white"><Edit2 size={14} /></button>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-[10px] uppercase text-gray-500 flex items-center gap-1 mb-1"><User size={10} /> {t.name}</label>
              <div className="flex items-center bg-[#333] rounded border border-white/10 px-2 py-1.5">
                <span className="text-sm flex-1">Single coping (cutback), sample</span>
                <ChevronDown size={14} className="text-gray-500" />
              </div>
            </div>
            <button className="mt-5 p-1.5 text-gray-400 hover:text-white"><Edit2 size={14} /></button>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-[10px] uppercase text-gray-500 flex items-center gap-1 mb-1"><User size={10} /> {t.technician}</label>
              <div className="flex items-center bg-[#333] rounded border border-white/10 px-2 py-1.5">
                <span className="text-sm flex-1">basic, demo</span>
                <ChevronDown size={14} className="text-gray-500" />
              </div>
            </div>
            <div className="w-20">
              <label className="text-[10px] uppercase text-gray-500 mb-1 block">ID</label>
              <div className="flex items-center bg-[#333] rounded border border-white/10 px-2 py-1.5">
                <span className="text-sm flex-1">99991</span>
                <ChevronDown size={14} className="text-gray-500" />
              </div>
            </div>
            <button className="mt-5 p-1.5 text-gray-400 hover:text-white"><Edit2 size={14} /></button>
          </div>
        </div>

        {/* Notes */}
        <div className="flex flex-col bg-black/20 rounded-lg border border-white/5 flex-1 min-h-[150px]">
          <div className="flex items-center justify-between p-2 border-b border-white/5">
            <span className="text-xs font-medium flex items-center gap-2"><FilePlus size={12} /> {t.notes}</span>
            <Maximize2 size={12} className="text-gray-500 cursor-pointer hover:text-white" />
          </div>
          <div className="p-3 text-xs text-gray-400 leading-relaxed overflow-y-auto">
            A reduced crown test sample.<br/><br/>
            Recommended video tutorials to use with this demo sample:<br/>
            Basic Features / Anatomic Coping with Cutback: https://youtu.be/...<br/>
            Crown Bottoms: https://youtu.be/...<br/><br/>
            Search Tags: #sample, #upperjaw, #posterior, #coping DSID-002
          </div>
        </div>

        {/* 3D Preview */}
        <div className="flex flex-col bg-black/20 rounded-lg border border-white/5 h-[200px]">
          <div className="flex text-xs border-b border-white/5">
            <div className="px-3 py-2 border-b-2 border-orange-500 text-white font-medium">PREVISUALIZACIÓN 3D</div>
            <div className="px-3 py-2 text-gray-500 hover:text-gray-300 cursor-pointer">IMÁGENES/DOCUMENTOS</div>
          </div>
          <div className="flex-1 relative flex items-center justify-center">
            {/* Placeholder for 3D preview */}
            <div className="w-24 h-32 bg-gradient-to-b from-yellow-600/20 to-yellow-800/20 rounded-lg border border-yellow-500/30 flex items-center justify-center">
               <Box className="text-yellow-600/50" size={32} />
            </div>
            <div className="absolute bottom-2 left-2 right-2 flex gap-2">
              <div className="flex-1 bg-white text-black text-[10px] font-bold px-2 py-1 rounded flex items-center">
                <span className="bg-green-500 w-2 h-2 rounded-full mr-2"></span> Escaneo
              </div>
              <button className="bg-[#444] hover:bg-[#555] text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 transition-colors">
                <FolderOpen size={10} /> Abrir en explorador
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MIDDLE PANEL: Odontogram */}
      <div className="flex-1 flex flex-col bg-[#1E1E1E] relative">
        <div className="p-6 flex items-center justify-between">
          <h2 className="text-3xl font-light text-white">{t.indication_materials}</h2>
          <div className="flex items-center gap-4 bg-black/20 px-4 py-2 rounded-lg border border-white/5">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">{t.patient}</span>
              <div className="w-8 h-4 bg-[#444] rounded-full relative cursor-pointer">
                <div className="absolute left-1 top-1 w-2 h-2 bg-white rounded-full"></div>
              </div>
              <span className="text-sm text-gray-400">{t.multidie}</span>
            </div>
          </div>
        </div>

        {/* Odontogram Area */}
        <div className="flex-1 relative">
          {/* Top Arch (1-16) */}
          {generateArch(1, 16, true)}
          
          {/* Bottom Arch (17-32) */}
          {generateArch(32, 17, false)}

          {/* Legend */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-orange-600 rounded-sm"></div>
              <span className="text-sm text-gray-300">Antagonista</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-teal-600 rounded-sm"></div>
              <span className="text-sm text-gray-300">Cofia anatómica</span>
            </div>
            <div className="text-xs text-gray-500 mt-2 text-center">
              Shift+Click para Antagonista
            </div>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="p-6 flex gap-4">
          <div className="flex-1">
            <label className="text-[10px] uppercase text-gray-500 mb-1 block">Colores</label>
            <div className="flex items-center bg-[#252526] rounded border border-white/10 px-3 py-2">
              <span className="text-sm flex-1">A1</span>
              <ChevronDown size={14} className="text-gray-500" />
            </div>
          </div>
          <div className="flex-1">
            <label className="text-[10px] uppercase text-gray-500 mb-1 block">Escaneado de la oclusión</label>
            <div className="flex items-center bg-[#252526] rounded border border-white/10 px-3 py-2">
              <span className="text-sm flex-1">Dos modelos en oclusión</span>
              <ChevronDown size={14} className="text-gray-500" />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Actions */}
      <div className="w-[280px] bg-[#252526] border-l border-white/10 flex flex-col">
        <div className="p-4 flex items-center justify-between border-b border-white/5">
          <h2 className="text-2xl font-light text-white">{t.actions}</h2>
          <div className="flex gap-2">
            <button onClick={() => setLanguage(language === 'en' ? 'es' : 'en')} className="text-xs font-bold text-gray-400 hover:text-white transition-colors px-2 py-1 rounded bg-white/5 border border-white/10">
              {language.toUpperCase()}
            </button>
            <User size={16} className="text-gray-400 mt-1" />
            <Settings size={16} className="text-gray-400 mt-1" />
          </div>
        </div>

        <div className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
          <button onClick={onEnter} className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400 group-hover:bg-purple-500/30 group-hover:scale-110 transition-all">
              <Box size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.design}</span>
          </button>

          <button className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400 group-hover:bg-blue-500/30 group-hover:scale-110 transition-all">
              <Layers size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.design_partials}</span>
          </button>

          <button className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center text-green-400 group-hover:bg-green-500/30 group-hover:scale-110 transition-all">
              <Activity size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.model_creator}</span>
          </button>

          <button className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center text-pink-400 group-hover:bg-pink-500/30 group-hover:scale-110 transition-all">
              <BrainCircuit size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.ai_design}</span>
          </button>

          <button className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center text-blue-500 group-hover:bg-blue-600/30 group-hover:scale-110 transition-all">
              <Settings size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.manufacture}</span>
          </button>

          <div className="h-px bg-white/10 my-2" />

          <button className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-green-400/20 flex items-center justify-center text-green-400 group-hover:bg-green-400/30 group-hover:scale-110 transition-all">
              <Share2 size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.share}</span>
          </button>

          <button className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-500/30 group-hover:scale-110 transition-all">
              <Copy size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.copy}</span>
          </button>

          <button className="flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left group">
            <div className="w-10 h-10 rounded-lg bg-fuchsia-500/20 flex items-center justify-center text-fuchsia-400 group-hover:bg-fuchsia-500/30 group-hover:scale-110 transition-all">
              <Printer size={20} />
            </div>
            <span className="text-sm font-medium text-gray-200 group-hover:text-white">{t.print}</span>
          </button>

        </div>

        <div className="p-4 flex items-center justify-between border-t border-white/5">
          <div className="text-2xl font-bold text-white tracking-tighter">
            Tlanti<span className={THEME.gradientText}>DB</span>
          </div>
          <div className="text-[10px] text-gray-500">v3.3-9512/64</div>
        </div>
      </div>

    </div>
  );
};
