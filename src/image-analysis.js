import { analyzeImagePixels, opaqueAnalysis } from './image-pixels.js';

function analyzeInWorker(image, signal) {
 return new Promise((resolve, reject) => {
  const worker = new Worker(new URL('./image-analysis-worker.js', import.meta.url), { type: 'module' });
  function finish(error, analysis) {
   worker.terminate();
   signal.removeEventListener('abort', abort);
   if (error) reject(error); else resolve(analysis);
  }
  function abort() { finish(signal.reason); }
  signal.addEventListener('abort', abort, { once: true });
  if (signal.aborted) { abort(); return; }
  worker.onmessage = ({ data }) => data.analysis ? finish(null, data.analysis) : finish(new Error('Worker image analysis failed'));
  worker.onmessageerror = () => finish(new Error('Worker image analysis response failed'));
  worker.onerror = event => {
   event.preventDefault();
   finish(new Error('Worker image analysis unavailable'));
  };
  try { worker.postMessage(image, [image]); }
  catch (error) { finish(error); }
 });
}

export async function inspectArtwork(image, { opaque, signal }) {
 signal.throwIfAborted();
 const width = image.naturalWidth, height = image.naturalHeight;
 if (opaque) return opaqueAnalysis(width, height);

 if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function') {
  let bitmap;
  try {
   // Copy from the browser-decoded image to keep native image orientation and color.
   bitmap = await createImageBitmap(image);
   signal.throwIfAborted();
   if (bitmap.width !== width || bitmap.height !== height) throw new Error('Bitmap orientation differs from the decoded image');
   return await analyzeInWorker(bitmap, signal);
  } catch {
   signal.throwIfAborted();
   // If this platform cannot create or transfer the bitmap, use the same tiled scan.
  } finally {
   bitmap?.close();
  }
 }
 return analyzeImagePixels(image, width, height, document.createElement('canvas'), async () => {
  // Let older browsers paint progress and handle Remove/replacement between tiles.
  await new Promise(resolve => setTimeout(resolve, 0));
  signal.throwIfAborted();
 });
}
