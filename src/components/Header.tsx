import React from 'react';
import { Sparkles, Cpu, Eye, ShieldCheck } from 'lucide-react';
import { DetectionStatus } from '../types';

interface HeaderProps {
  status: DetectionStatus;
  backendName: string;
}

export const Header: React.FC<HeaderProps> = ({ status, backendName }) => {
  const getStatusBadge = () => {
    switch (status) {
      case 'camera_active':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live Detection Active
          </span>
        );
      case 'loading_model':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
            Loading AI Weights...
          </span>
        );
      case 'model_ready':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            Model Ready
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-700/50 text-slate-400 border border-slate-700">
            Detection Paused
          </span>
        );
      case 'permission_required':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Camera Permission Required
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700/60">
            Idle
          </span>
        );
    }
  };

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 shadow-inner">
            <Eye className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">VisionAI</h1>
              <span className="text-[10px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                v2.0 Local
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Real-Time Object Detection in Your Browser
            </p>
          </div>
        </div>

        {/* Status badges & Tech specifications */}
        <div className="flex items-center flex-wrap gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-slate-900/80 text-slate-300 border border-slate-800">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>AI Model:</span>
            <span className="font-mono text-emerald-400 font-medium">COCO-SSD</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-slate-900/80 text-slate-300 border border-slate-800">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>Engine:</span>
            <span className="font-mono text-cyan-400 font-medium">{backendName}</span>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-slate-900/80 text-slate-300 border border-slate-800">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">100% Client-Side</span>
          </div>

          {getStatusBadge()}
        </div>
      </div>
    </header>
  );
};
