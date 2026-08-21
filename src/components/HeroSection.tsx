import React from 'react';
import { Camera, Image as ImageIcon, Sparkles } from 'lucide-react';
import { AppMode } from '../types';

interface HeroSectionProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ mode, onModeChange }) => {
  return (
    <section className="pt-6 pb-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Point your camera at everyday objects and watch AI recognize them instantly.
          </h2>
          <p className="mt-1.5 text-sm text-slate-400 font-medium">
            100% browser-based <span className="text-slate-600">•</span> No images uploaded <span className="text-slate-600">•</span> Real-time AI
          </p>
        </div>

        {/* Mode Toggle Bar */}
        <div className="flex items-center p-1 bg-slate-900/90 border border-slate-800 rounded-xl self-start md:self-auto shrink-0 shadow-sm">
          <button
            id="tab-live-camera"
            type="button"
            onClick={() => onModeChange('camera')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
              mode === 'camera'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Live Camera</span>
          </button>
          <button
            id="tab-upload-image"
            type="button"
            onClick={() => onModeChange('image')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
              mode === 'image'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>Upload Image</span>
          </button>
        </div>
      </div>
    </section>
  );
};
