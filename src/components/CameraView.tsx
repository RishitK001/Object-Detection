import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  AlertCircle,
  RefreshCw,
  Maximize2,
  Scan,
  Download,
  Loader2,
  Sparkles
} from 'lucide-react';
import { DetectedObject, DetectionStatus } from '../types';
import { drawDetections, createSnapshotCanvas } from '../utils/canvasDrawer';

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  status: DetectionStatus;
  isStreaming: boolean;
  isPaused: boolean;
  detections: DetectedObject[];
  errorMessage: string | null;
  onStartCamera: () => void;
  onRetry: () => void;
  onCaptureSnapshot: (dataUrl: string) => void;
}

export const CameraView: React.FC<CameraViewProps> = ({
  videoRef,
  canvasRef,
  status,
  isStreaming,
  isPaused,
  detections,
  errorMessage,
  onStartCamera,
  onRetry,
  onCaptureSnapshot,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showScanline, setShowScanline] = useState(true);
  const [scanPos, setScanPos] = useState(0);

  // Scanline animation loop
  useEffect(() => {
    if (!isStreaming || isPaused || !showScanline) return;
    let animId: number;
    let start = performance.now();

    const animate = (time: number) => {
      const elapsed = (time - start) / 2400; // 2.4s cycle
      setScanPos(elapsed % 1);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [isStreaming, isPaused, showScanline]);

  // Synchronize canvas dimensions & redraw detections
  const updateCanvasLayout = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!video || !canvas || !container) return;

    const displayWidth = video.clientWidth;
    const displayHeight = video.clientHeight;

    if (displayWidth === 0 || displayHeight === 0) return;

    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }

    const videoNativeWidth = video.videoWidth || displayWidth;
    const videoNativeHeight = video.videoHeight || displayHeight;

    const scaleX = displayWidth / videoNativeWidth;
    const scaleY = displayHeight / videoNativeHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawDetections(ctx, detections, scaleX, scaleY, {
        showScanline: isStreaming && !isPaused && showScanline,
        scanlinePosition: scanPos,
      });
    }
  }, [videoRef, canvasRef, detections, isStreaming, isPaused, showScanline, scanPos]);

  // Run redraw on detections or resize
  useEffect(() => {
    updateCanvasLayout();
  }, [updateCanvasLayout]);

  // ResizeObserver for window and layout changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      updateCanvasLayout();
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [updateCanvasLayout]);

  const handleTakeSnapshot = () => {
    if (!videoRef.current || !isStreaming) return;
    const dataUrl = createSnapshotCanvas(videoRef.current, detections);
    if (dataUrl) {
      onCaptureSnapshot(dataUrl);
    }
  };

  return (
    <div className="relative w-full rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-lg flex flex-col">
      {/* Video & Canvas Stage */}
      <div
        ref={containerRef}
        className="relative w-full aspect-video sm:aspect-[16/10] lg:aspect-[16/9] bg-slate-950 flex items-center justify-center overflow-hidden"
      >
        {/* Live HTML5 Video Element */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`w-full h-full object-contain ${
            isStreaming ? 'block' : 'hidden'
          }`}
          onLoadedMetadata={updateCanvasLayout}
        />

        {/* Live Canvas Overlay for Bounding Boxes */}
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 pointer-events-none w-full h-full ${
            isStreaming ? 'block' : 'hidden'
          }`}
        />

        {/* HUD Top Bar Overlay (When Streaming) */}
        {isStreaming && (
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
            <div className="flex items-center gap-2 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800/80 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono font-medium text-slate-200 uppercase tracking-wider">
                Live Feed
              </span>
              <span className="text-slate-500">•</span>
              <span className="font-mono text-emerald-400 font-semibold">
                {detections.length} {detections.length === 1 ? 'Target' : 'Targets'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-md p-1 rounded-lg border border-slate-800/80">
              <button
                type="button"
                onClick={() => setShowScanline(!showScanline)}
                title={showScanline ? 'Disable scanline HUD' : 'Enable scanline HUD'}
                className={`p-1.5 rounded-md transition-colors ${
                  showScanline
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Scan className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleTakeSnapshot}
                title="Capture Snapshot with Detections"
                className="p-1.5 rounded-md text-slate-300 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Loading Experience State */}
        {status === 'loading_model' && (
          <div className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4 animate-pulse">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
            </div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              Loading Vision Model...
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-sm">
              Preparing real-time object detection and compiling TensorFlow.js graph weights.
            </p>
            <div className="mt-5 w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-400 rounded-full animate-[progress_1.5s_ease-in-out_infinite]" />
            </div>
          </div>
        )}

        {/* Error Handling State */}
        {status === 'error' && (
          <div className="absolute inset-0 z-20 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-4">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              Camera Access Issue
            </h3>
            <p className="mt-1.5 text-sm text-slate-400 max-w-md">
              {errorMessage || 'Unable to access the camera. Please check your browser permissions.'}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Permission</span>
            </button>
          </div>
        )}

        {/* Empty Camera State (Initial Idle / Stop State) */}
        {!isStreaming && status !== 'loading_model' && status !== 'error' && (
          <div className="flex flex-col items-center justify-center p-8 text-center max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 mb-4 shadow-inner">
              <Camera className="w-8 h-8 stroke-[1.8]" />
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight">
              Ready to See with AI?
            </h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Allow camera access to start detecting objects in real time. All neural processing runs 100% locally on your device.
            </p>
            <button
              id="btn-start-object-detection"
              type="button"
              onClick={onStartCamera}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/10 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Object Detection</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
