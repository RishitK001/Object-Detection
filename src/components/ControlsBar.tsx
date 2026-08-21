import React from 'react';
import {
  Play,
  Square,
  Pause,
  RefreshCw,
  Trash2,
  Camera,
  Sliders,
  ShieldCheck,
  CameraOff
} from 'lucide-react';
import { DetectionStatus, CameraDevice } from '../types';

interface ControlsBarProps {
  status: DetectionStatus;
  isStreaming: boolean;
  isPaused: boolean;
  confidenceThreshold: number;
  availableCameras: CameraDevice[];
  onStartCamera: () => void;
  onStopCamera: () => void;
  onTogglePause: () => void;
  onSwitchCamera: () => void;
  onClearResults: () => void;
  onThresholdChange: (value: number) => void;
}

export const ControlsBar: React.FC<ControlsBarProps> = ({
  status,
  isStreaming,
  isPaused,
  confidenceThreshold,
  availableCameras,
  onStartCamera,
  onStopCamera,
  onTogglePause,
  onSwitchCamera,
  onClearResults,
  onThresholdChange,
}) => {
  const isModelLoading = status === 'loading_model';

  return (
    <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
      {/* Primary Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {!isStreaming ? (
            <button
              id="btn-start-camera-main"
              type="button"
              onClick={onStartCamera}
              disabled={isModelLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] transition-all shadow-md shadow-emerald-500/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Camera & Detect Objects</span>
            </button>
          ) : (
            <>
              <button
                id="btn-stop-camera"
                type="button"
                onClick={onStopCamera}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition-all cursor-pointer"
              >
                <Square className="w-4 h-4" />
                <span>Stop Camera</span>
              </button>

              <button
                id="btn-pause-resume"
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700/80 border border-slate-700 transition-all cursor-pointer"
              >
                {isPaused ? (
                  <>
                    <Play className="w-4 h-4 fill-current text-emerald-400" />
                    <span>Resume Detection</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 text-amber-400" />
                    <span>Pause Detection</span>
                  </>
                )}
              </button>

              {availableCameras.length > 1 && (
                <button
                  id="btn-switch-camera"
                  type="button"
                  onClick={onSwitchCamera}
                  title="Switch to next camera"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 text-cyan-400" />
                  <span className="hidden sm:inline">Switch Camera</span>
                </button>
              )}
            </>
          )}

          <button
            id="btn-clear-results"
            type="button"
            onClick={onClearResults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-slate-200 bg-slate-850 hover:bg-slate-800 border border-slate-800 transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-slate-400" />
            <span>Clear</span>
          </button>
        </div>

        {/* Confidence Threshold Slider */}
        <div className="flex items-center gap-3 w-full sm:w-auto bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800/80">
          <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium">
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            <span>Min Confidence:</span>
          </div>
          <div className="flex items-center gap-2.5 flex-1 sm:w-44">
            <input
              id="slider-confidence-threshold"
              type="range"
              min="30"
              max="90"
              step="5"
              value={Math.round(confidenceThreshold * 100)}
              onChange={(e) => onThresholdChange(Number(e.target.value) / 100)}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
            />
            <span className="font-mono text-xs font-semibold text-emerald-400 w-9 text-right">
              {Math.round(confidenceThreshold * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Privacy First Banner */}
      <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-950/40 border border-slate-800/60 text-xs text-slate-400">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <p>
          <strong className="text-slate-200 font-semibold">Privacy First:</strong> Your camera frames are processed locally in your browser and are never uploaded to any server.
        </p>
      </div>
    </div>
  );
};
