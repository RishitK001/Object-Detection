import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ControlsBar } from './components/ControlsBar';
import { CameraView } from './components/CameraView';
import { ImageUploadView } from './components/ImageUploadView';
import { DetectionDashboard } from './components/DetectionDashboard';
import { SnapshotModal } from './components/SnapshotModal';
import { Footer } from './components/Footer';
import {
  AppMode,
  DetectedObject,
  DetectionStatus,
  PerformanceMetrics,
  CameraDevice,
} from './types';
import { loadCocoModel, runObjectDetection, getActiveBackendName } from './utils/tfModel';

export default function App() {
  const [mode, setMode] = useState<AppMode>('camera');
  const [status, setStatus] = useState<DetectionStatus>('idle');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.5);
  const [detections, setDetections] = useState<DetectedObject[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [backendName, setBackendName] = useState<string>('WEBGL');
  const [availableCameras, setAvailableCameras] = useState<CameraDevice[]>([]);
  const [currentCameraIndex, setCurrentCameraIndex] = useState<number>(0);

  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 0,
    latencyMs: 0,
    resolution: { width: 0, height: 0 },
    detectedCount: 0,
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const modelRef = useRef<cocoSsd.ObjectDetection | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isDetectingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const confidenceRef = useRef<number>(confidenceThreshold);

  // Performance telemetry refs
  const frameCountRef = useRef<number>(0);
  const lastFpsTimestampRef = useRef<number>(performance.now());

  // Keep ref synchronized with state
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    confidenceRef.current = confidenceThreshold;
  }, [confidenceThreshold]);

  // Discover available media devices
  useEffect(() => {
    async function getDevices() {
      try {
        if (!navigator.mediaDevices?.enumerateDevices) return;
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices
          .filter((d) => d.kind === 'videoinput')
          .map((d, index) => ({
            deviceId: d.deviceId,
            label: d.label || `Camera ${index + 1}`,
          }));
        setAvailableCameras(videoDevices);
      } catch (err) {
        console.warn('Could not enumerate video devices:', err);
      }
    }
    getDevices();
  }, []);

  // Pre-load TensorFlow model in background for instant responsiveness
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { model, backend } = await loadCocoModel();
        if (mounted) {
          modelRef.current = model;
          setBackendName(backend.toUpperCase());
          if (status === 'idle') {
            setStatus('model_ready');
          }
        }
      } catch (err) {
        console.warn('Background model pre-load note:', err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [status]);

  // Clean up camera stream and animation frames on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const stopCameraStream = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
    isDetectingRef.current = false;
  }, []);

  // Continuous real-time detection loop
  const detectionLoop = useCallback(async () => {
    const video = videoRef.current;
    const model = modelRef.current;

    if (!video || !model || !isDetectingRef.current) {
      return;
    }

    if (
      video.readyState === HTMLMediaElement.HAVE_ENOUGH_DATA &&
      !isPausedRef.current &&
      video.videoWidth > 0
    ) {
      try {
        const { objects, latencyMs } = await runObjectDetection(
          model,
          video,
          confidenceRef.current
        );

        setDetections(objects);

        // Calculate live FPS
        frameCountRef.current += 1;
        const now = performance.now();
        const elapsed = now - lastFpsTimestampRef.current;

        if (elapsed >= 1000) {
          const liveFps = Math.round((frameCountRef.current * 1000) / elapsed);
          setMetrics({
            fps: liveFps,
            latencyMs,
            resolution: { width: video.videoWidth, height: video.videoHeight },
            detectedCount: objects.length,
          });
          frameCountRef.current = 0;
          lastFpsTimestampRef.current = now;
        } else {
          setMetrics((prev) => ({
            ...prev,
            latencyMs,
            detectedCount: objects.length,
          }));
        }
      } catch (loopErr) {
        console.error('Detection loop exception:', loopErr);
      }
    }

    if (isDetectingRef.current) {
      animationFrameRef.current = requestAnimationFrame(detectionLoop);
    }
  }, []);

  // Start live webcam detection
  const startCamera = async (deviceId?: string) => {
    setErrorMessage(null);
    stopCameraStream();

    try {
      // 1. Ensure Model is Loaded
      if (!modelRef.current) {
        setStatus('loading_model');
        const { model, backend } = await loadCocoModel();
        modelRef.current = model;
        setBackendName(backend.toUpperCase());
      }

      // 2. Request Camera Stream
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : {
              facingMode: 'user',
              width: { ideal: 1280, max: 1920 },
              height: { ideal: 720, max: 1080 },
            },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      mediaStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsStreaming(true);
      setIsPaused(false);
      isPausedRef.current = false;
      setStatus('camera_active');
      isDetectingRef.current = true;

      // Start the inference loop
      animationFrameRef.current = requestAnimationFrame(detectionLoop);
    } catch (err: any) {
      console.error('Camera activation error:', err);
      stopCameraStream();

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setStatus('error');
        setErrorMessage(
          'Camera access was denied. Please allow camera permissions in your browser address bar to detect objects in real time.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setStatus('error');
        setErrorMessage('No camera device was found on your system.');
      } else {
        setStatus('error');
        setErrorMessage(
          `Unable to access camera: ${err.message || 'Please check hardware connections.'}`
        );
      }
    }
  };

  const handleStopCamera = () => {
    stopCameraStream();
    setStatus('model_ready');
    setDetections([]);
    setMetrics({
      fps: 0,
      latencyMs: 0,
      resolution: { width: 0, height: 0 },
      detectedCount: 0,
    });
  };

  const handleTogglePause = () => {
    if (!isStreaming) return;
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    isPausedRef.current = nextPaused;
    setStatus(nextPaused ? 'paused' : 'camera_active');
  };

  const handleSwitchCamera = () => {
    if (availableCameras.length <= 1) return;
    const nextIndex = (currentCameraIndex + 1) % availableCameras.length;
    setCurrentCameraIndex(nextIndex);
    startCamera(availableCameras[nextIndex].deviceId);
  };

  const handleClearResults = () => {
    setDetections([]);
    setMetrics((prev) => ({ ...prev, detectedCount: 0 }));
  };

  // Image Upload Detection Handler
  const handleImageSelected = async (imageElement: HTMLImageElement) => {
    try {
      if (!modelRef.current) {
        setStatus('loading_model');
        const { model, backend } = await loadCocoModel();
        modelRef.current = model;
        setBackendName(backend.toUpperCase());
        setStatus('model_ready');
      }

      const { objects, latencyMs } = await runObjectDetection(
        modelRef.current!,
        imageElement,
        confidenceThreshold
      );

      setDetections(objects);
      setMetrics({
        fps: 0,
        latencyMs,
        resolution: {
          width: imageElement.naturalWidth,
          height: imageElement.naturalHeight,
        },
        detectedCount: objects.length,
      });
    } catch (err) {
      console.error('Image detection error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col bg-grid-pattern">
      {/* Top Application Bar */}
      <Header status={status} backendName={backendName} />

      {/* Main Workspace Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Hero Banner with Mode Switcher */}
        <HeroSection
          mode={mode}
          onModeChange={(newMode) => {
            if (newMode === 'image' && isStreaming) {
              handleStopCamera();
            }
            setMode(newMode);
          }}
        />

        {/* Action Controls & Privacy Guarantee */}
        <ControlsBar
          status={status}
          isStreaming={isStreaming}
          isPaused={isPaused}
          confidenceThreshold={confidenceThreshold}
          availableCameras={availableCameras}
          onStartCamera={() => startCamera()}
          onStopCamera={handleStopCamera}
          onTogglePause={handleTogglePause}
          onSwitchCamera={handleSwitchCamera}
          onClearResults={handleClearResults}
          onThresholdChange={setConfidenceThreshold}
        />

        {/* Center Visual Stage & Telemetry Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Visual Stage (Camera or Image Mode) */}
          <div className="lg:col-span-8 space-y-6">
            {mode === 'camera' ? (
              <CameraView
                videoRef={videoRef}
                canvasRef={canvasRef}
                status={status}
                isStreaming={isStreaming}
                isPaused={isPaused}
                detections={detections}
                errorMessage={errorMessage}
                onStartCamera={() => startCamera()}
                onRetry={() => startCamera()}
                onCaptureSnapshot={(url) => setSnapshotUrl(url)}
              />
            ) : (
              <ImageUploadView
                onImageSelected={handleImageSelected}
                detections={detections}
                isDetecting={status === 'loading_model'}
                onCaptureSnapshot={(url) => setSnapshotUrl(url)}
              />
            )}
          </div>

          {/* Real-Time Telemetry & Object Cards Dashboard */}
          <div className="lg:col-span-4">
            <div className="sticky top-20">
              <DetectionDashboard
                status={status}
                detections={detections}
                metrics={metrics}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Snapshot Preview / Export Modal */}
      <SnapshotModal
        imageUrl={snapshotUrl}
        onClose={() => setSnapshotUrl(null)}
      />

      {/* Footer Branding */}
      <Footer />
    </div>
  );
}
