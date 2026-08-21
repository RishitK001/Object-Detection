import React from 'react';
import {
  Activity,
  Layers,
  Gauge,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  Loader2,
  Box
} from 'lucide-react';
import { DetectedObject, DetectionStatus, PerformanceMetrics } from '../types';

interface DetectionDashboardProps {
  status: DetectionStatus;
  detections: DetectedObject[];
  metrics: PerformanceMetrics;
}

interface GroupedClassItem {
  count: number;
  maxScore: number;
  color: string;
  displayName: string;
}

export const DetectionDashboard: React.FC<DetectionDashboardProps> = ({
  status,
  detections,
  metrics,
}) => {
  // Aggregate multiple objects of the same type: e.g. Person × 3
  const classCounts: Record<string, GroupedClassItem> = {};
  for (const obj of detections) {
    if (!classCounts[obj.class]) {
      classCounts[obj.class] = {
        count: 0,
        maxScore: obj.score,
        color: obj.color,
        displayName: obj.displayName,
      };
    }
    classCounts[obj.class].count += 1;
    if (obj.score > classCounts[obj.class].maxScore) {
      classCounts[obj.class].maxScore = obj.score;
    }
  }

  const groupedList: [string, GroupedClassItem][] = Object.entries(classCounts).sort(
    (a, b) => b[1].count - a[1].count
  );

  const getStatusTextAndIcon = () => {
    switch (status) {
      case 'loading_model':
        return {
          text: 'Loading AI Model...',
          color: 'text-amber-400',
          bg: 'bg-amber-500/10 border-amber-500/20',
          icon: <Loader2 className="w-4 h-4 animate-spin text-amber-400" />,
        };
      case 'model_ready':
        return {
          text: 'Model Ready',
          color: 'text-cyan-400',
          bg: 'bg-cyan-500/10 border-cyan-500/20',
          icon: <CheckCircle2 className="w-4 h-4 text-cyan-400" />,
        };
      case 'camera_active':
        return {
          text: 'Camera Active',
          color: 'text-emerald-400',
          bg: 'bg-emerald-500/10 border-emerald-500/20',
          icon: <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />,
        };
      case 'paused':
        return {
          text: 'Detection Paused',
          color: 'text-slate-400',
          bg: 'bg-slate-800 border-slate-700',
          icon: <PauseCircle className="w-4 h-4 text-slate-400" />,
        };
      case 'permission_required':
        return {
          text: 'Camera Permission Required',
          color: 'text-rose-400',
          bg: 'bg-rose-500/10 border-rose-500/20',
          icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
        };
      default:
        return {
          text: 'Model Ready (Idle)',
          color: 'text-slate-300',
          bg: 'bg-slate-800/80 border-slate-700/60',
          icon: <CheckCircle2 className="w-4 h-4 text-slate-400" />,
        };
    }
  };

  const statusInfo = getStatusTextAndIcon();

  return (
    <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 space-y-5 shadow-sm">
      {/* Header & Status */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">Live Detection Dashboard</h3>
            <p className="text-xs text-slate-400">Real-time inference telemetry</p>
          </div>
        </div>

        {/* Live Status Chip */}
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${statusInfo.bg}`}>
          {statusInfo.icon}
          <span className={statusInfo.color}>{statusInfo.text}</span>
        </div>
      </div>

      {/* Metrics Row: Total Objects, Live FPS, Latency */}
      <div className="grid grid-cols-3 gap-3">
        {/* Total Objects */}
        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium mb-1">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>Objects</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">
            {detections.length}
          </div>
        </div>

        {/* Live FPS */}
        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium mb-1">
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
            <span>FPS</span>
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-400 tracking-tight">
            {metrics.fps > 0 ? metrics.fps : '--'}
          </div>
        </div>

        {/* Latency */}
        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium mb-1">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Latency</span>
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400 tracking-tight">
            {metrics.latencyMs > 0 ? `${metrics.latencyMs}ms` : '--'}
          </div>
        </div>
      </div>

      {/* Grouped Counts Summary (e.g. Person x 3) */}
      <div>
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center justify-between">
          <span>Grouped Summary</span>
          <span className="font-mono text-[11px] text-slate-500">
            {groupedList.length} unique {groupedList.length === 1 ? 'class' : 'classes'}
          </span>
        </div>

        {groupedList.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {groupedList.map(([className, item]) => (
              <div
                key={className}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs shadow-inner"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-semibold text-white">
                  {item.displayName}
                </span>
                <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 text-[11px]">
                  × {item.count}
                </span>
                <span className="font-mono text-slate-400 text-[10px]">
                  (peak {Math.round(item.maxScore * 100)}%)
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-4 text-center text-xs text-slate-500 border border-dashed border-slate-800/80 rounded-xl">
            No objects currently in frame
          </div>
        )}
      </div>

      {/* Detected Objects Individual Cards */}
      <div>
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center justify-between">
          <span>Detected Objects ({detections.length})</span>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {detections.length > 0 ? (
            detections.map((obj, index) => {
              const confidencePct = Math.round(obj.score * 100);
              return (
                <div
                  key={obj.id || index}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700/80 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-md shrink-0 shadow-sm"
                      style={{ backgroundColor: obj.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {obj.displayName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Box: [{Math.round(obj.bbox[0])}, {Math.round(obj.bbox[1])}, {Math.round(obj.bbox[2])}×{Math.round(obj.bbox[3])}]
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-bold text-emerald-400">
                      {confidencePct}% confidence
                    </div>
                    <div className="w-20 h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${confidencePct}%`,
                          backgroundColor: obj.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-800/80 rounded-xl">
              <Box className="w-5 h-5 mx-auto mb-1.5 text-slate-600" />
              Point your camera or upload an image to see detection cards
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
