import React, { useState, useEffect } from 'react';
import { TlantiDB } from './components/TlantiDB';
import { CadInterface } from './components/CadInterface';
import { Preloader } from './components/Preloader';
import { AnimatePresence } from 'framer-motion';
import { ThemeMode } from './types';
import { ToastProvider } from './components/ui/use-toast';

const App: React.FC = () => {
  const [hasEntered, setHasEntered] = useState(false);
  const [loading, setLoading] = useState(true);

  const [language, setLanguage] = useState<'en' | 'es' | 'fr' | 'it' | 'pt' | 'ru'>('en');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');

  useEffect(() => {
    // Apply theme to body
    if (themeMode === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
      document.documentElement.style.setProperty('--bg-color', '#f5f5f5');
      document.documentElement.style.setProperty('--text-color', '#000000');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      document.documentElement.style.setProperty('--bg-color', '#000000');
      document.documentElement.style.setProperty('--text-color', '#ffffff');
    }
  }, [themeMode]);

  useEffect(() => {
    // Simulate initial asset loading
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ToastProvider>
      <AnimatePresence>
        {loading && <Preloader />}
      </AnimatePresence>
      
      {!loading && (
        <>
          {!hasEntered ? (
            <TlantiDB 
              onEnter={() => setHasEntered(true)} 
              language={language} 
              setLanguage={setLanguage} 
              themeMode={themeMode}
              setThemeMode={setThemeMode}
            />
          ) : (
            <CadInterface 
              language={language} 
              setLanguage={setLanguage} 
              themeMode={themeMode}
              setThemeMode={setThemeMode}
            />
          )}
        </>
      )}
    </ToastProvider>
  );
};

export default App;