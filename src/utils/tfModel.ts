import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import { DetectedObject } from '../types';
import { formatLabel, getClassColor } from './labels';

let cachedModel: cocoSsd.ObjectDetection | null = null;
let modelLoadingPromise: Promise<cocoSsd.ObjectDetection> | null = null;
let currentBackend: string = 'webgl';

/**
 * Initializes TensorFlow backend (WebGL preferred for GPU acceleration)
 * and loads the COCO-SSD object detection neural network model.
 */
export async function loadCocoModel(
  onProgress?: (step: string) => void
): Promise<{ model: cocoSsd.ObjectDetection; backend: string }> {
  if (cachedModel) {
    return { model: cachedModel, backend: currentBackend };
  }

  if (modelLoadingPromise) {
    const model = await modelLoadingPromise;
    return { model, backend: currentBackend };
  }

  modelLoadingPromise = (async () => {
    try {
      onProgress?.('Initializing TensorFlow WebGL acceleration...');
      await tf.ready();

      // Try setting WebGL backend for GPU acceleration
      try {
        await tf.setBackend('webgl');
        currentBackend = tf.getBackend();
      } catch (err) {
        console.warn('WebGL backend initialization failed, falling back to CPU:', err);
        await tf.setBackend('cpu');
        currentBackend = tf.getBackend();
      }

      onProgress?.('Downloading and preparing COCO-SSD weights...');
      // Load COCO-SSD lite_mobilenet_v2 for real-time latency
      const model = await cocoSsd.load({
        base: 'lite_mobilenet_v2',
      });

      cachedModel = model;
      onProgress?.('Model ready');
      return model;
    } catch (error) {
      modelLoadingPromise = null;
      console.error('Failed to load COCO-SSD model:', error);
      throw error;
    }
  })();

  const model = await modelLoadingPromise;
  return { model, backend: currentBackend };
}

/**
 * Runs local neural network inference on an image or video element.
 * All computation occurs 100% inside client browser.
 */
export async function runObjectDetection(
  model: cocoSsd.ObjectDetection,
  element: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  minConfidence: number = 0.5
): Promise<{ objects: DetectedObject[]; latencyMs: number }> {
  const startTime = performance.now();

  try {
    const rawPredictions = await model.detect(element, 20, minConfidence);
    const latencyMs = Math.round(performance.now() - startTime);

    const objects: DetectedObject[] = rawPredictions
      .filter((pred) => pred.score >= minConfidence)
      .map((pred, index) => {
        const rawClass = pred.class;
        const displayName = formatLabel(rawClass);
        const color = getClassColor(rawClass);

        return {
          id: `${rawClass}-${index}-${Math.round(pred.bbox[0])}-${Math.round(pred.bbox[1])}`,
          bbox: pred.bbox as [number, number, number, number],
          class: rawClass,
          displayName,
          score: pred.score,
          color,
          timestamp: Date.now(),
        };
      });

    return { objects, latencyMs };
  } catch (error) {
    console.error('Detection inference error:', error);
    return { objects: [], latencyMs: 0 };
  }
}

export function getActiveBackendName(): string {
  return currentBackend.toUpperCase();
}
