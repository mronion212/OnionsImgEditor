import { analyzeImagePixels } from './image-pixels.js';

self.onmessage = async ({ data: bitmap }) => {
 try {
  const analysis = await analyzeImagePixels(bitmap, bitmap.width, bitmap.height, new OffscreenCanvas(1, 1));
  self.postMessage({ analysis });
 } catch {
  self.postMessage({ error: true });
 } finally {
  bitmap.close();
 }
};
