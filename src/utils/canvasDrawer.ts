import { DetectedObject } from '../types';

export interface RenderOptions {
  showCrosshairs?: boolean;
  showScanline?: boolean;
  scanlinePosition?: number; // 0 to 1
}

/**
 * Draws precision bounding boxes and labels on an HTML5 canvas overlay.
 * Handles responsive scaling between native video/image resolution and display dimensions.
 */
export function drawDetections(
  ctx: CanvasRenderingContext2D,
  detections: DetectedObject[],
  scaleX: number = 1,
  scaleY: number = 1,
  options: RenderOptions = {}
) {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);

  // Optional subtle laser scanline
  if (options.showScanline && options.scanlinePosition !== undefined) {
    const scanY = options.scanlinePosition * height;
    const gradient = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
    gradient.addColorStop(0, 'rgba(16, 185, 129, 0)');
    gradient.addColorStop(0.5, 'rgba(16, 185, 129, 0.4)');
    gradient.addColorStop(1, 'rgba(16, 185, 129, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, scanY - 12, width, 24);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, scanY);
    ctx.lineTo(width, scanY);
    ctx.stroke();
  }

  // Draw each detected object with clean minimalism styling
  detections.forEach((obj) => {
    const [rawX, rawY, rawW, rawH] = obj.bbox;
    const x = rawX * scaleX;
    const y = rawY * scaleY;
    const w = rawW * scaleX;
    const h = rawH * scaleY;

    const color = obj.color || '#10b981';
    const confidencePct = Math.round(obj.score * 100);
    const labelText = `${obj.displayName} — ${confidencePct}%`;

    // 1. Subtle semi-transparent box fill
    ctx.fillStyle = hexToRgba(color, 0.08);
    ctx.fillRect(x, y, w, h);

    // 2. Crisp perimeter bounding box
    ctx.strokeStyle = hexToRgba(color, 0.6);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    // 3. Precision geometric corner brackets
    const bracketLen = Math.min(14, Math.min(w, h) / 3);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    // Top-left corner
    ctx.beginPath();
    ctx.moveTo(x, y + bracketLen);
    ctx.lineTo(x, y);
    ctx.lineTo(x + bracketLen, y);
    ctx.stroke();

    // Top-right corner
    ctx.beginPath();
    ctx.moveTo(x + w - bracketLen, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + bracketLen);
    ctx.stroke();

    // Bottom-left corner
    ctx.beginPath();
    ctx.moveTo(x, y + h - bracketLen);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + bracketLen, y + h);
    ctx.stroke();

    // Bottom-right corner
    ctx.beginPath();
    ctx.moveTo(x + w - bracketLen, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y + h - bracketLen);
    ctx.stroke();

    // 4. Clean Minimalist Label Tag
    ctx.font = '600 12px "Plus Jakarta Sans", -apple-system, sans-serif';
    const textMetrics = ctx.measureText(labelText);
    const textWidth = textMetrics.width;
    const tagHeight = 22;
    const tagPaddingX = 8;
    const tagWidth = textWidth + tagPaddingX * 2 + 10; // Extra room for indicator dot

    // Tag position (above box if space permits, else inside top)
    const tagY = y > tagHeight + 6 ? y - tagHeight - 4 : y + 4;
    const tagX = Math.max(0, Math.min(x, width - tagWidth));

    // Tag background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    roundRect(ctx, tagX, tagY, tagWidth, tagHeight, 4);
    ctx.fill();

    // Tag border
    ctx.strokeStyle = hexToRgba(color, 0.5);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Colored indicator dot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(tagX + 8, tagY + tagHeight / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Label text
    ctx.fillStyle = '#f8fafc';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, tagX + 16, tagY + tagHeight / 2 + 0.5);
  });
}

function hexToRgba(hex: string, alpha: number): string {
  const sanitized = hex.replace('#', '');
  const r = parseInt(sanitized.substring(0, 2), 16) || 16;
  const g = parseInt(sanitized.substring(2, 4), 16) || 185;
  const b = parseInt(sanitized.substring(4, 6), 16) || 129;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Creates a combined image snapshot with detection overlay for downloading or previewing.
 */
export function createSnapshotCanvas(
  mediaElement: HTMLVideoElement | HTMLImageElement,
  detections: DetectedObject[]
): string {
  const canvas = document.createElement('canvas');
  const naturalWidth =
    'videoWidth' in mediaElement ? mediaElement.videoWidth : mediaElement.naturalWidth;
  const naturalHeight =
    'videoHeight' in mediaElement ? mediaElement.videoHeight : mediaElement.naturalHeight;

  canvas.width = naturalWidth || 1280;
  canvas.height = naturalHeight || 720;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Draw base image/video frame
  ctx.drawImage(mediaElement, 0, 0, canvas.width, canvas.height);

  // Draw overlay detections at 1:1 natural scale
  drawDetections(ctx, detections, 1, 1);

  // Add subtle brand watermark
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.textBaseline = 'bottom';
  ctx.fillText('VisionAI • 100% Client-Side Detection', 16, canvas.height - 16);

  return canvas.toDataURL('image/png');
}
