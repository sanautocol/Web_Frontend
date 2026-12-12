// Annexure layout shared by PDF, Word and the on-screen preview (backend/src/services/layout.js is the original).
// sizes: [[pixelWidth, pixelHeight, hasCaption], ...]  W,H: usable area. Returns frames positioned inside W x H.
// - One image keeps its natural size (shrunk only if it would not fit the page).
// - Several images are all placed on ONE page, using the grid that shows them largest.
// - An image with a caption gets `capH` extra space under it, inside the same frame.
export function fitLayout(sizes, W, H, gap = 10, pad = 7, capH = 0) {
  const n = sizes.length;
  if (!n) return { cols: 0, rows: 0, cw: W, ch: H, items: [] };
  let best;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols),
      cw = (W - gap * (cols - 1)) / cols,
      ch = (H - gap * (rows - 1)) / rows,
      items = sizes.map((s) => {
        const w0 = (s ? s[0] : 400) * 0.75,
          h0 = (s ? s[1] : 300) * 0.75,
          cap = s && s[2] ? capH : 0,
          k = Math.min((cw - 2 * pad) / w0, (ch - 2 * pad - cap) / h0, 1);
        return { w: w0 * k, h: h0 * k, cap };
      }),
      area = items.reduce((t, i) => t + i.w * i.h, 0);
    if (!best || area > best.area * 1.001) best = { cols, rows, cw, ch, items, area };
  }
  const { cols, rows, cw, ch } = best;
  return {
    cols,
    rows,
    cw,
    ch,
    items: best.items.map((t, i) => {
      const r = Math.floor(i / cols),
        c = i % cols,
        inRow = Math.min(cols, n - r * cols),
        fw = Math.max(t.w + 2 * pad, t.cap ? Math.min(cw, 150) : 0),
        fh = t.h + 2 * pad + t.cap;
      return {
        x: ((cols - inRow) * (cw + gap)) / 2 + c * (cw + gap) + (cw - fw) / 2,
        y: r * (ch + gap) + (n === 1 ? 0 : (ch - fh) / 2),
        fw,
        fh,
        w: t.w,
        h: t.h,
        cap: t.cap,
        pad,
      };
    }),
  };
}
