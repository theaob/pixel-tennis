/** Pixel-art grid maths, kept free of three.js so it can be unit tested. */

/** Render pixels along the screen's shorter side: the size of the chunky pixels. */
export const PIXELS_SHORT_SIDE = 330;

/**
 * Size of the low-res render target and of the canvas on screen.
 *
 * The pixel size is chosen in device pixels and is always a whole number, so every
 * render pixel covers the same square block of physical pixels and nearest-neighbour
 * upscaling stays sharp on high-DPI phones (no uneven or smeared pixels). It is based
 * on the shorter side, so a portrait phone gets about as many pixels across the court
 * as a desktop window does vertically.
 */
export function pixelGrid(w, h, dpr) {
  const ratio = dpr > 0 ? dpr : 1;
  const dw = Math.round(w * ratio);
  const dh = Math.round(h * ratio);
  const px = Math.max(2, Math.round(Math.min(dw, dh) / PIXELS_SHORT_SIDE));
  const rw = Math.max(1, Math.ceil(dw / px));
  const rh = Math.max(1, Math.ceil(dh / px));
  return { px, rw, rh, cssW: (rw * px) / ratio, cssH: (rh * px) / ratio };
}
