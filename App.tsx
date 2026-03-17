import React, { useState, useEffect } from 'react';
import { TlantiDB } from './components/TlantiDB';
import { CadInterface } from './components/CadInterface';
import { Preloader } from './components/Preloader';
import { AnimatePresence } from 'framer-motion';

const App: React.FC = () => {
  const [hasEntered, setHasEntered] = useState(false);
  const [loading, setLoading] = useState(true);

  const [language, setLanguage] = useState<'en' | 'es' | 'fr' | 'it' | 'pt' | 'ru'>('en');

  useEffect(() => {
    // Simulate initial asset loading
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <AnimatePresence>
        {loading && <Preloader />}
      </AnimatePresence>
      
      {!loading && (
        <>
          {!hasEntered ? (
            <TlantiDB onEnter={() => setHasEntered(true)} language={language} setLanguage={setLanguage} />
          ) : (
            <CadInterface language={language} setLanguage={setLanguage} />
          )}
        </>
      )}
    </>
  );
};

export default App;