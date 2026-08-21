import React from 'react';
import { ShieldCheck, Cpu } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-900 bg-slate-950/80 py-6 mt-12 text-center text-xs text-slate-500">
      <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="font-medium text-slate-400">
            VisionAI 100% Client-Side Engine
          </span>
        </div>

        <p className="font-medium text-slate-400">
          Built with Google AI Studio <span className="text-slate-700">•</span> TensorFlow.js <span className="text-slate-700">•</span> COCO-SSD
        </p>

        <div className="flex items-center gap-4 text-slate-500 text-[11px]">
          <span>Zero Server Data Transmission</span>
          <span>•</span>
          <span>WebGL Acceleration</span>
        </div>
      </div>
    </footer>
  );
};
