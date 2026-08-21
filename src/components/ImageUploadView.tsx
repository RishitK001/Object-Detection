import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Upload, Image as ImageIcon, Sparkles, Download, AlertCircle, RefreshCw } from 'lucide-react';
import { DetectedObject } from '../types';
import { drawDetections, createSnapshotCanvas } from '../utils/canvasDrawer';

interface ImageUploadViewProps {
  onImageSelected: (imageElement: HTMLImageElement) => void;
  detections: DetectedObject[];
  isDetecting: boolean;
  onCaptureSnapshot: (dataUrl: string) => void;
}

const SAMPLE_IMAGES = [
  {
    name: 'Work Desk & Laptop',
    url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80',
    desc: 'Laptop, coffee cup, keyboard',
  },
  {
    name: 'Office Meeting',
    url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80',
    desc: 'People, laptops, chairs',
  },
  {
    name: 'Workspace Table',
    url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
    desc: 'Laptop, smartphone, mouse',
  },
];

export const ImageUploadView: React.FC<ImageUploadViewProps> = ({
  onImageSelected,
  detections,
  isDetecting,
  onCaptureSnapshot,
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(SAMPLE_IMAGES[0].url);
  const [imageName, setImageName] = useState<string>('Work Desk & Laptop');
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Redraw canvas overlay whenever detections or layout change
  const updateCanvasLayout = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const displayWidth = img.clientWidth;
    const displayHeight = img.clientHeight;

    if (displayWidth === 0 || displayHeight === 0) return;

    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }

    const nativeWidth = img.naturalWidth || displayWidth;
    const nativeHeight = img.naturalHeight || displayHeight;

    const scaleX = displayWidth / nativeWidth;
    const scaleY = displayHeight / nativeHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawDetections(ctx, detections, scaleX, scaleY);
    }
  }, [detections]);

  useEffect(() => {
    updateCanvasLayout();
  }, [updateCanvasLayout]);

  // ResizeObserver for window changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      updateCanvasLayout();
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [updateCanvasLayout]);

  const handleImageLoad = () => {
    if (imgRef.current) {
      updateCanvasLayout();
      onImageSelected(imgRef.current);
    }
  };

  const processFile = (file: File) => {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setUploadError('Please select a JPG, JPEG, PNG, or WEBP image file.');
      return;
    }

    setUploadError(null);
    setImageName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof e.target?.result === 'string') {
        setImageSrc(e.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleTakeSnapshot = () => {
    if (!imgRef.current) return;
    const dataUrl = createSnapshotCanvas(imgRef.current, detections);
    if (dataUrl) {
      onCaptureSnapshot(dataUrl);
    }
  };

  return (
    <div className="space-y-4">
      {/* Upload Stage & Canvas Area */}
      <div
        ref={containerRef}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`relative w-full aspect-video sm:aspect-[16/10] lg:aspect-[16/9] bg-slate-950 rounded-2xl border ${
          isDragOver ? 'border-emerald-400 bg-emerald-950/20' : 'border-slate-800'
        } overflow-hidden shadow-lg flex items-center justify-center`}
      >
        {imageSrc ? (
          <>
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Uploaded target"
              crossOrigin="anonymous"
              onLoad={handleImageLoad}
              className="w-full h-full object-contain"
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 pointer-events-none w-full h-full"
            />

            {/* Stage Controls Overlay */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
              <div className="flex items-center gap-2 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800/80 text-xs">
                <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-medium text-slate-300 truncate max-w-[180px] sm:max-w-xs">
                  {imageName}
                </span>
                <span className="text-slate-500">•</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  {detections.length} {detections.length === 1 ? 'Object' : 'Objects'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-md p-1 rounded-lg border border-slate-800/80">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Choose another image"
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleTakeSnapshot}
                  title="Export snapshot"
                  className="p-1.5 rounded-md text-slate-300 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 mb-3 shadow-inner">
              <Upload className="w-7 h-7 stroke-[1.8]" />
            </div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              Upload Image for AI Detection
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Drag and drop JPG, JPEG, PNG, or WEBP files here
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 px-5 py-2 rounded-xl text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-all cursor-pointer"
            >
              Browse Files
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {uploadError && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Preset Demo Images Quick Selector */}
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sample Scenes</span>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Custom File
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SAMPLE_IMAGES.map((sample) => {
            const isSelected = imageSrc === sample.url;
            return (
              <button
                key={sample.name}
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setImageName(sample.name);
                  setImageSrc(sample.url);
                }}
                className={`flex items-center gap-3 p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
                }`}
              >
                <img
                  src={sample.url}
                  alt={sample.name}
                  className="w-12 h-12 rounded-lg object-cover border border-slate-700/60 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {sample.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {sample.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
