import React from 'react';
import { motion } from 'framer-motion';
import { THEME } from '../types';

export const Preloader: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
      className="fixed inset-0 z-[100] bg-[#050505] flex flex-col items-center justify-center"
    >
       <div className="relative">
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 180, 360],
              filter: ["blur(0px)", "blur(4px)", "blur(0px)"]
            }}
            transition={{
              duration: 2,
              ease: "easeInOut",
              repeat: Infinity,
            }}
            className={`w-24 h-24 rounded-full border-4 border-transparent border-t-[#FA93FA] border-r-[#C967E8]`}
          />
          <div className="absolute inset-0 flex items-center justify-center font-bold text-2xl tracking-tighter text-white">
            TL
          </div>
       </div>
       <motion.h2 
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ delay: 0.5 }}
         className="mt-8 text-xl font-light text-gray-400"
       >
         Loading <span className={THEME.gradientText}>Tlanti4CAD</span> Environment
       </motion.h2>
    </motion.div>
  );
};