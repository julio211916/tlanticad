import React, { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { CadInterface } from './components/CadInterface';
import { Preloader } from './components/Preloader';
import { AnimatePresence } from 'framer-motion';

const App: React.FC = () => {
  const [hasEntered, setHasEntered] = useState(false);
  const [loading, setLoading] = useState(true);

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
            <LandingPage onEnter={() => setHasEntered(true)} />
          ) : (
            <CadInterface />
          )}
        </>
      )}
    </>
  );
};

export default App;