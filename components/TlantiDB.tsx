import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { THEME, Language, ThemeMode } from '../types';
import { TRANSLATIONS } from '../utils/translations';
import { 
  FilePlus, FolderOpen, Save, Copy, Edit2, Maximize2, 
  Settings, User, Box, BrainCircuit, Printer, Share2, 
  ScanLine, Layers, Activity, ChevronDown, Sun, Moon,
  Scan, Target, Syringe, Smile
} from 'lucide-react';
import clsx from 'clsx';

interface Props {
  onEnter: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

export const TlantiDB: React.FC<Props> = ({ onEnter, language, setLanguage, themeMode, setThemeMode }) => {
  const t = TRANSLATIONS[language];
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  const [antagonistTeeth, setAntagonistTeeth] = useState<number[]>([]);

  // Form State
  const [clientName, setClientName] = useState('DEMO CASE');
  const [clientId, setClientId] = useState('99999');
  const [projectName, setProjectName] = useState('Single coping (cutback)');
  const [technicianName, setTechnicianName] = useState('basic, demo');
  const [technicianId, setTechnicianId] = useState('99991');
  const [notes, setNotes] = useState('A reduced crown test sample.\n\nRecommended video tutorials to use with this demo sample:\nBasic Features / Anatomic Coping with Cutback: https://youtu.be/...\nCrown Bottoms: https://youtu.be/...\n\nSearch Tags: #sample, #upperjaw, #posterior, #coping DSID-002');

  // Time State
  const [currentTime, setCurrentTime] = useState(new Date());
  const [timeZone, setTimeZone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const titleText = "Hola DENTAL DESIGNER";
  const titleVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };
  const letterVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  };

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
          "absolute flex items-center justify-center w-10 h-10 rounded-full border cursor-pointer transition-colors duration-200 font-mono text-sm",
          isSelected ? "bg-text-display border-text-display text-black" : 
          isAntagonist ? "bg-accent border-accent text-white" :
          "bg-transparent border-border-visible text-text-secondary hover:border-text-primary hover:text-text-primary"
        )}
        style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
      >
        <span>{num}</span>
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

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // File Input Ref
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleIconClick = (action: string) => {
    // Simple feedback for now
    console.log(`Action triggered: ${action}`);
    if (action === 'load' && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);

  return (
    <div className="w-full h-screen bg-black text-text-primary flex overflow-hidden font-sans">
      
      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-surface border border-border p-6 rounded-lg w-[400px] flex flex-col gap-6"
          >
            <div className="flex justify-between items-center border-b border-border pb-4">
              <h3 className="text-xl font-display text-text-display">Settings</h3>
              <button onClick={() => setIsSettingsOpen(false)} className="text-text-secondary hover:text-text-primary">✕</button>
            </div>
            
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-mono uppercase tracking-widest text-text-secondary">Timezone</label>
                <select 
                  value={timeZone}
                  onChange={(e) => setTimeZone(e.target.value)}
                  className="bg-surface-raised border border-border p-2 text-sm font-mono text-text-primary focus:border-text-primary outline-none"
                >
                  {Intl.supportedValuesOf('timeZone').map(tz => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-border">
              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="px-4 py-2 bg-text-display text-black font-mono text-xs uppercase tracking-widest font-bold rounded hover:bg-white transition-colors"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Hidden File Input */}
      <input type="file" ref={fileInputRef} className="hidden" accept=".stl,.obj,.ply" />

      {/* LEFT PANEL: Project Details */}
      <motion.div 
        initial={false}
        animate={{ width: isLeftPanelOpen ? 380 : 0, opacity: isLeftPanelOpen ? 1 : 0 }}
        className="flex flex-col border-r border-border bg-surface overflow-hidden whitespace-nowrap"
      >
        <div className="p-6 gap-6 flex flex-col h-full overflow-y-auto min-w-[380px]">
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-start">
              <motion.h1 
                className="text-2xl font-display tracking-tight text-text-display"
                variants={titleVariants}
                initial="hidden"
                animate="show"
              >
                {titleText.split('').map((char, i) => (
                  <motion.span key={i} variants={letterVariants} className="inline-block whitespace-pre">
                    {char}
                  </motion.span>
                ))}
              </motion.h1>
            </div>
            
            <div className="text-[10px] font-mono uppercase tracking-widest text-text-secondary flex flex-col gap-1">
              <span>{currentTime.toLocaleDateString(language, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</span>
              <span>{currentTime.toLocaleTimeString(language, { timeZone })} • {timeZone}</span>
            </div>

            <div className="flex gap-2 mt-2">
              <button onClick={() => handleIconClick('new')} className="p-2 border border-border-visible rounded hover:border-text-primary text-text-secondary hover:text-text-primary transition-colors" title={t.new}><FilePlus size={16} strokeWidth={1.5} /></button>
              <button onClick={() => handleIconClick('load')} className="p-2 border border-border-visible rounded hover:border-text-primary text-text-secondary hover:text-text-primary transition-colors" title={t.load}><FolderOpen size={16} strokeWidth={1.5} /></button>
              <button onClick={() => handleIconClick('save')} className="p-2 border border-border-visible rounded hover:border-text-primary text-text-secondary hover:text-text-primary transition-colors" title={t.save}><Save size={16} strokeWidth={1.5} /></button>
              <button onClick={() => handleIconClick('duplicate')} className="p-2 border border-border-visible rounded hover:border-text-primary text-text-secondary hover:text-text-primary transition-colors" title={t.duplicate}><Copy size={16} strokeWidth={1.5} /></button>
            </div>
          </div>

          <div className="text-xs font-mono uppercase tracking-widest text-accent">SELECT NEXT ACTION IN TOOLBAR</div>

          {/* Form Fields */}
          <div className="flex flex-col gap-6">
            <div className="flex gap-4">
              <div className="flex-1 group">
                <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary flex items-center gap-2 mb-2 group-focus-within:text-text-primary transition-colors"><User size={12} strokeWidth={1.5} /> {t.client}</label>
                <div className="flex items-center border-b border-border-visible pb-2 group-focus-within:border-text-primary transition-colors">
                  <input 
                    type="text" 
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="bg-transparent text-sm font-mono flex-1 text-text-primary focus:outline-none focus:text-text-display transition-colors w-full"
                  />
                </div>
              </div>
              <div className="w-24 group">
                <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary mb-2 block group-focus-within:text-text-primary transition-colors">ID</label>
                <div className="flex items-center border-b border-border-visible pb-2 group-focus-within:border-text-primary transition-colors">
                  <input 
                    type="text" 
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="bg-transparent text-sm font-mono flex-1 text-text-primary focus:outline-none focus:text-text-display transition-colors w-full"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-1 group">
                <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary flex items-center gap-2 mb-2 group-focus-within:text-text-primary transition-colors"><User size={12} strokeWidth={1.5} /> {t.name}</label>
                <div className="flex items-center border-b border-border-visible pb-2 group-focus-within:border-text-primary transition-colors">
                  <input 
                    type="text" 
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="bg-transparent text-sm font-mono flex-1 text-text-primary focus:outline-none focus:text-text-display transition-colors w-full"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-1 group">
                <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary flex items-center gap-2 mb-2 group-focus-within:text-text-primary transition-colors"><User size={12} strokeWidth={1.5} /> {t.technician}</label>
                <div className="flex items-center border-b border-border-visible pb-2 group-focus-within:border-text-primary transition-colors">
                  <input 
                    type="text" 
                    value={technicianName}
                    onChange={(e) => setTechnicianName(e.target.value)}
                    className="bg-transparent text-sm font-mono flex-1 text-text-primary focus:outline-none focus:text-text-display transition-colors w-full"
                  />
                </div>
              </div>
              <div className="w-24 group">
                <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary mb-2 block group-focus-within:text-text-primary transition-colors">ID</label>
                <div className="flex items-center border-b border-border-visible pb-2 group-focus-within:border-text-primary transition-colors">
                  <input 
                    type="text" 
                    value={technicianId}
                    onChange={(e) => setTechnicianId(e.target.value)}
                    className="bg-transparent text-sm font-mono flex-1 text-text-primary focus:outline-none focus:text-text-display transition-colors w-full"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="flex flex-col border border-border flex-1 min-h-[150px] mt-4 group">
            <div className="flex items-center justify-between p-3 border-b border-border group-focus-within:border-text-primary transition-colors">
              <span className="text-[11px] font-mono uppercase tracking-widest text-text-secondary flex items-center gap-2 group-focus-within:text-text-primary transition-colors"><FilePlus size={12} strokeWidth={1.5} /> {t.notes}</span>
              <Maximize2 size={12} className="text-text-secondary cursor-pointer hover:text-text-primary" strokeWidth={1.5} />
            </div>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="p-4 text-sm text-text-secondary leading-relaxed overflow-y-auto bg-transparent resize-none h-full focus:outline-none focus:text-text-primary transition-colors"
            />
          </div>

          {/* 3D Preview */}
          <div className="flex flex-col border border-border h-[240px] mt-4">
            <div className="flex text-[11px] font-mono uppercase tracking-widest border-b border-border">
              <div className="px-4 py-3 border-b-2 border-text-display text-text-display">3D PREVIEW</div>
              <div className="px-4 py-3 text-text-secondary hover:text-text-primary cursor-pointer">IMAGES/DOCS</div>
            </div>
            <div className="flex-1 relative flex items-center justify-center bg-surface-raised">
              <div className="w-24 h-32 border border-border-visible flex items-center justify-center">
                 <Box className="text-text-disabled" size={32} strokeWidth={1} />
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex gap-2">
                <div className="flex-1 bg-surface border border-border text-text-primary text-[11px] font-mono uppercase tracking-widest px-3 py-2 flex items-center">
                  <span className="bg-success w-2 h-2 mr-2"></span> SCAN
                </div>
                <button className="bg-surface border border-border hover:border-text-primary text-text-primary text-[11px] font-mono uppercase tracking-widest px-3 py-2 flex items-center gap-2 transition-colors">
                  <FolderOpen size={12} strokeWidth={1.5} /> OPEN
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* MIDDLE PANEL: Odontogram */}
      <div className="flex-1 flex flex-col bg-black relative">
        {/* Toggle Left Panel Button */}
        <button 
          onClick={() => setIsLeftPanelOpen(!isLeftPanelOpen)}
          className="absolute left-4 top-8 z-20 p-2 bg-surface border border-border rounded-lg text-text-secondary hover:text-text-primary transition-colors"
        >
          <Layers size={16} />
        </button>

        <div className="p-8 pl-16 flex items-center justify-between">
          <h2 className="text-4xl font-display tracking-tight text-text-display">{t.indication_materials}</h2>
          <div className="flex items-center gap-4 border border-border px-4 py-2">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">{t.patient}</span>
              <div className="w-10 h-5 border border-border-visible relative cursor-pointer">
                <div className="absolute left-1 top-1 w-3 h-3 bg-text-display"></div>
              </div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">{t.multidie}</span>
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
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 bg-accent"></div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">Antagonist</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 bg-text-display"></div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-text-secondary">Anatomic Coping</span>
            </div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-text-disabled mt-4 text-center">
              SHIFT+CLICK FOR ANTAGONIST
            </div>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="p-8 flex gap-8">
          <div className="flex-1 group">
            <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary mb-2 block group-focus-within:text-text-primary transition-colors">COLORS</label>
            <div className="flex items-center border-b border-border-visible pb-2 group-focus-within:border-text-primary transition-colors relative">
              <select className="bg-transparent text-base font-mono flex-1 text-text-primary focus:outline-none focus:text-text-display transition-colors w-full appearance-none cursor-pointer">
                <option value="A1" className="bg-surface text-text-primary">A1</option>
                <option value="A2" className="bg-surface text-text-primary">A2</option>
                <option value="A3" className="bg-surface text-text-primary">A3</option>
                <option value="B1" className="bg-surface text-text-primary">B1</option>
                <option value="C1" className="bg-surface text-text-primary">C1</option>
              </select>
              <ChevronDown size={16} className="text-text-secondary group-focus-within:text-text-primary transition-colors absolute right-0 pointer-events-none" strokeWidth={1.5} />
            </div>
          </div>
          <div className="flex-1 group">
            <label className="text-[11px] font-mono uppercase tracking-widest text-text-secondary mb-2 block group-focus-within:text-text-primary transition-colors">OCCLUSION SCAN</label>
            <div className="flex items-center border-b border-border-visible pb-2 group-focus-within:border-text-primary transition-colors relative">
              <select className="bg-transparent text-base font-mono flex-1 text-text-primary focus:outline-none focus:text-text-display transition-colors w-full appearance-none cursor-pointer">
                <option value="two_models" className="bg-surface text-text-primary">Two models in occlusion</option>
                <option value="single_model" className="bg-surface text-text-primary">Single model</option>
                <option value="bite_registration" className="bg-surface text-text-primary">Bite registration</option>
              </select>
              <ChevronDown size={16} className="text-text-secondary group-focus-within:text-text-primary transition-colors absolute right-0 pointer-events-none" strokeWidth={1.5} />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Actions */}
      <div className="w-[280px] bg-surface border-l border-border flex flex-col z-10 relative">
        <div className="p-4 flex items-center justify-between border-b border-border">
          <h2 className="text-xl font-display tracking-tight text-text-display">{t.actions}</h2>
          <div className="flex gap-3 items-center">
            <button onClick={() => setLanguage(language === 'en' ? 'es' : 'en')} className="text-[10px] font-mono uppercase tracking-widest text-text-secondary hover:text-text-primary transition-colors">
              {language}
            </button>
            <button onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')} className="text-text-secondary hover:text-text-primary transition-colors" title="Toggle Theme">
              {themeMode === 'dark' ? <Sun size={14} strokeWidth={1.5} /> : <Moon size={14} strokeWidth={1.5} />}
            </button>
            <User size={14} className="text-text-secondary hover:text-text-primary cursor-pointer" strokeWidth={1.5} />
            <button onClick={() => setIsSettingsOpen(true)} className="text-text-secondary hover:text-text-primary transition-colors" title="Settings">
              <Settings size={14} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <motion.div 
          className="flex-1 p-4 flex flex-col gap-1 overflow-y-auto"
          initial="hidden"
          animate="show"
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: { staggerChildren: 0.05 }
            }
          }}
        >
          <motion.button 
            variants={{
              hidden: { opacity: 0, y: 10, filter: 'blur(4px)' },
              show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { type: 'spring', stiffness: 300, damping: 24 } }
            }}
            onClick={onEnter} 
            className="flex items-center gap-3 p-3 mb-2 border border-border hover:border-text-primary transition-all duration-300 text-left group bg-text-display text-black rounded-lg justify-center hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_15px_rgba(250,147,250,0.15)]"
          >
            <span className="text-[12px] font-mono uppercase tracking-widest font-bold">{t.design}</span>
          </motion.button>

          {[
            { icon: Layers, label: t.design_partials },
            { icon: Activity, label: t.model_creator },
            { icon: BrainCircuit, label: t.ai_design },
            { icon: Scan, label: t.dicom_viewer },
            { icon: Target, label: t.surgical_guide },
            { icon: Syringe, label: t.implant },
            { icon: Smile, label: t.orthocad },
            { icon: Settings, label: t.manufacture },
            { divider: true },
            { icon: Share2, label: t.share },
            { icon: Copy, label: t.copy },
            { icon: Printer, label: t.print },
          ].map((item, i) => (
            item.divider ? (
              <motion.div 
                key={`div-${i}`}
                variants={{
                  hidden: { opacity: 0, scaleX: 0 },
                  show: { opacity: 1, scaleX: 1, transition: { duration: 0.4 } }
                }}
                className="h-px bg-border my-2 origin-left" 
              />
            ) : (
              <motion.button 
                key={i}
                variants={{
                  hidden: { opacity: 0, x: -10, filter: 'blur(4px)' },
                  show: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { type: 'spring', stiffness: 300, damping: 24 } }
                }}
                whileHover={{ x: 4, backgroundColor: 'var(--color-surface-raised)' }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-4 p-3 rounded-lg border border-transparent hover:border-border transition-all duration-200 text-left group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-text-display/0 via-text-display/5 to-text-display/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out" />
                <item.icon size={18} className="text-text-secondary group-hover:text-text-display transition-colors relative z-10" strokeWidth={1.5} />
                <span className="text-[12px] font-mono uppercase tracking-widest text-text-secondary group-hover:text-text-primary transition-colors relative z-10">{item.label}</span>
              </motion.button>
            )
          ))}
        </motion.div>

        <div className="p-4 flex items-center justify-between border-t border-border bg-surface z-10">
          <div className="text-xl font-display tracking-tight text-text-display">
            TLANTI<span className="text-text-secondary">DB</span>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-text-disabled">v3.3-9512/64</div>
        </div>
      </div>

    </div>
  );
};
