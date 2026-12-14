const TILE_SIZE = 1024;
const fullBounds = (width, height) => ({ left: 0, top: 0, right: width, bottom: height });

export function opaqueAnalysis(width, height) {
 const bounds = fullBounds(width, height);
 // Automatic outline color is not used for opaque sources.
 return { hasTransparency: false, hasArtwork: true, bounds, framingBounds: bounds, outlineColor: 'black' };
}

export async function analyzeImagePixels(image, width, height, canvas, yieldBetweenTiles) {
 canvas.width = Math.min(TILE_SIZE, width);
 canvas.height = Math.min(TILE_SIZE, height);
 const ctx = canvas.getContext('2d', { willReadFrequently: true });
 if (!ctx) throw new Error('Image analysis canvas unavailable');

 const left = new Int32Array(256).fill(width), top = new Int32Array(256).fill(height);
 const right = new Int32Array(256), bottom = new Int32Array(256);
 let hasTransparency = false, peakAlpha = 0, luminance = 0, weight = 0;

 // Read every pixel in bounded tiles. A reduced preview can miss thin artwork.
 for (let ty = 0; ty < height; ty += canvas.height) {
  for (let tx = 0; tx < width; tx += canvas.width) {
   if (yieldBetweenTiles) await yieldBetweenTiles();
   const tw = Math.min(canvas.width, width - tx), th = Math.min(canvas.height, height - ty);
   ctx.clearRect(0, 0, canvas.width, canvas.height);
   ctx.drawImage(image, tx, ty, tw, th, 0, 0, tw, th);
   const data = ctx.getImageData(0, 0, tw, th).data;
   let i = 0;
   for (let y = ty; y < ty + th; y++) {
    for (let x = tx; x < tx + tw; x++, i += 4) {
     const alpha = data[i + 3];
     if (alpha < 255) hasTransparency = true;
     if (alpha === 0) continue;
     if (alpha > peakAlpha) peakAlpha = alpha;
     if (x < left[alpha]) left[alpha] = x;
     if (x >= right[alpha]) right[alpha] = x + 1;
     if (y < top[alpha]) top[alpha] = y;
     if (y >= bottom[alpha]) bottom[alpha] = y + 1;
     luminance += (.2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]) * alpha;
     weight += alpha;
    }
   }
  }
 }

 const hasArtwork = peakAlpha > 0;
 function boundsFrom(minAlpha) {
  if (!hasArtwork) return fullBounds(width, height);
  const bounds = { left: width, top: height, right: 0, bottom: 0 };
  for (let alpha = minAlpha; alpha <= peakAlpha; alpha++) {
   bounds.left = Math.min(bounds.left, left[alpha]);
   bounds.top = Math.min(bounds.top, top[alpha]);
   bounds.right = Math.max(bounds.right, right[alpha]);
   bounds.bottom = Math.max(bounds.bottom, bottom[alpha]);
  }
  return bounds;
 }
 return {
  hasTransparency, hasArtwork,
  bounds: boundsFrom(1),
  // Keep faint accents while ignoring near-invisible noise, relative to peak alpha.
  framingBounds: boundsFrom(Math.max(1, Math.ceil(peakAlpha * .02))),
  outlineColor: weight && luminance / weight < 140 ? 'white' : 'black'
 };
}
