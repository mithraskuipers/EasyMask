// Chroma Key -> Transparent GIF
// No build step needed at runtime: this file is pre-compiled to app.js.
// Everything here runs locally in the browser. No ffmpeg, no server-side
// processing, no uploads. gif.js (vendor/gif.js + vendor/gif.worker.js)
// is the only third-party piece, and it ships inside this project.

// ---- Minimal type shim for the EyeDropper API (Chrome/Edge only) ----
interface EyeDropperResult {
  sRGBHex: string;
}
interface EyeDropper {
  open(): Promise<EyeDropperResult>;
}
declare const EyeDropper: { new (): EyeDropper } | undefined;

// ---- gif.js shim (loaded via vendor/gif.js as a global) ----
interface GifJsOptions {
  workers?: number;
  quality?: number;
  workerScript?: string;
  width?: number;
  height?: number;
  transparent?: string | null;
  dither?: boolean | string;
  background?: string;
  repeat?: number;
}
interface GifJsInstance {
  addFrame(
    el: CanvasImageSource | ImageData,
    opts?: { delay?: number; copy?: boolean }
  ): void;
  on(evt: "progress", cb: (p: number) => void): void;
  on(evt: "finished", cb: (blob: Blob) => void): void;
  render(): void;
}
declare const GIF: { new (opts: GifJsOptions): GifJsInstance };

// Raw source of gif.js's worker script, embedded at build time (see build.sh).
// Turning it into a Blob URL means the worker never has to be loaded as a
// separate file - which sidesteps the file:// worker restriction entirely.
declare const GIF_WORKER_SRC: string;

// ---------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function baseName(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    // If we're already effectively at this time (e.g. the very first frame,
    // right after the initial load-time seek to 0), the browser won't fire
    // a "seeked" event because nothing actually changes - so don't wait for one.
    if (Math.abs(video.currentTime - time) < 0.015) {
      resolve();
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("seeked", onSeeked);
      clearTimeout(timer);
      resolve();
    };
    const onSeeked = () => finish();
    // Safety net: some browsers silently decline to fire "seeked" when two
    // requested times decode to the same underlying frame. Never hang forever.
    const timer = setTimeout(finish, 600);

    video.addEventListener("seeked", onSeeked);
    video.currentTime = time;
  });
}

// A color that's extremely unlikely to occur in real footage. Keyed-out
// pixels get painted this exact color, then gif.js is told to treat this
// color as the transparent index. This sidesteps any ambiguity about how
// alpha channels are (or aren't) handled during GIF quantization.
const MAGIC_TRANSPARENT: [number, number, number] = [255, 3, 218];
const MAGIC_HEX = rgbToHex(...MAGIC_TRANSPARENT); // for CSS/canvas use
// gif.js's encoder does raw bitwise math on this value (c & 0xFF0000, etc).
// JS parses "0x01fe03" as a number automatically; it does NOT parse "#01fe03" -
// that silently becomes NaN -> 0, which pointed the "transparent" index at
// whatever palette entry was closest to black instead of our marker color.
const MAGIC_HEX_GIFJS = `0x${MAGIC_HEX.slice(1)}`;

// ---------------------------------------------------------------------
// App state
// ---------------------------------------------------------------------

interface State {
  file: File | null;
  videoUrl: string | null;
  keyColor: [number, number, number] | null;
  tolerance: number; // 0-100
  feather: number; // 0-100, softens the edge of the key
  fps: number;
  maxWidth: number;
  quality: number; // gif.js quality, lower = better/slower
}

const state: State = {
  file: null,
  videoUrl: null,
  keyColor: null,
  tolerance: 28,
  feather: 12,
  fps: 12,
  maxWidth: 480,
  quality: 8,
};

// ---------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------

const dropzone = $<HTMLDivElement>("dropzone");
const fileInput = $<HTMLInputElement>("fileInput");
const browseBtn = $<HTMLButtonElement>("browseBtn");
const fileNameEl = $<HTMLSpanElement>("fileName");

const sourceVideo = $<HTMLVideoElement>("sourceVideo");
const previewCanvas = $<HTMLCanvasElement>("previewCanvas");
const previewCtx = previewCanvas.getContext("2d", { willReadFrequently: true })!;

const pickColorBtn = $<HTMLButtonElement>("pickColorBtn");
const swatch = $<HTMLDivElement>("swatch");
const swatchHex = $<HTMLSpanElement>("swatchHex");
const clickHint = $<HTMLParagraphElement>("clickHint");

const toleranceSlider = $<HTMLInputElement>("tolerance");
const toleranceVal = $<HTMLSpanElement>("toleranceVal");
const featherSlider = $<HTMLInputElement>("feather");
const featherVal = $<HTMLSpanElement>("featherVal");
const fpsSlider = $<HTMLInputElement>("fps");
const fpsVal = $<HTMLSpanElement>("fpsVal");
const widthSlider = $<HTMLInputElement>("maxWidth");
const widthVal = $<HTMLSpanElement>("maxWidthVal");
const qualitySlider = $<HTMLInputElement>("quality");
const qualityVal = $<HTMLSpanElement>("qualityVal");

const convertBtn = $<HTMLButtonElement>("convertBtn");
const progressWrap = $<HTMLDivElement>("progressWrap");
const progressBar = $<HTMLDivElement>("progressBar");
const progressLabel = $<HTMLSpanElement>("progressLabel");
const statusEl = $<HTMLDivElement>("status");

let rawFrameData: ImageData | null = null; // first-frame pixels, undisturbed

// ---------------------------------------------------------------------
// File loading (drag & drop + browse)
// ---------------------------------------------------------------------

function setStatus(msg: string, tone: "idle" | "busy" | "error" | "ok" = "idle"): void {
  statusEl.textContent = msg;
  statusEl.dataset.tone = tone;
}

["dragenter", "dragover"].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add("dragActive");
  })
);
["dragleave", "drop"].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragActive");
  })
);
dropzone.addEventListener("drop", (e) => {
  const f = e.dataTransfer?.files?.[0];
  if (f) loadFile(f);
});
dropzone.addEventListener("click", () => fileInput.click());
browseBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  fileInput.click();
});
fileInput.addEventListener("change", () => {
  const f = fileInput.files?.[0];
  if (f) loadFile(f);
});

function loadFile(file: File): void {
  if (!file.type.includes("video") && !/\.mp4$/i.test(file.name)) {
    setStatus("That doesn't look like a video file. Drop an .mp4 instead.", "error");
    return;
  }
  state.file = file;
  state.keyColor = null;
  swatch.style.background = "transparent";
  swatchHex.textContent = "none picked yet";
  fileNameEl.textContent = file.name;

  if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
  state.videoUrl = URL.createObjectURL(file);
  sourceVideo.src = state.videoUrl;
  convertBtn.disabled = true;
  dropzone.classList.add("hasFile");
  setStatus("Loading first frame…", "busy");
}

sourceVideo.addEventListener("loadeddata", async () => {
  await seekTo(sourceVideo, 0);
  drawFirstFrame();
  setStatus("Frame loaded. Pick the color you want to remove.", "idle");
});

function drawFirstFrame(): void {
  const vw = sourceVideo.videoWidth;
  const vh = sourceVideo.videoHeight;
  previewCanvas.width = vw;
  previewCanvas.height = vh;
  previewCtx.drawImage(sourceVideo, 0, 0, vw, vh);
  rawFrameData = previewCtx.getImageData(0, 0, vw, vh);
  renderPreviewWithKey();
}

// ---------------------------------------------------------------------
// Color picking: native EyeDropper if available, click-to-pick fallback
// ---------------------------------------------------------------------

const hasEyeDropper = typeof EyeDropper !== "undefined";
if (!hasEyeDropper) {
  clickHint.hidden = false;
  pickColorBtn.textContent = "Click the frame below to pick a color";
  pickColorBtn.disabled = true;
}

pickColorBtn.addEventListener("click", async () => {
  if (!hasEyeDropper) return;
  try {
    const dropper = new EyeDropper!();
    const result = await dropper.open();
    setKeyColor(hexToRgb(result.sRGBHex));
  } catch {
    // user cancelled the eyedropper - no-op
  }
});

previewCanvas.addEventListener("click", (e) => {
  if (!rawFrameData) return;
  const rect = previewCanvas.getBoundingClientRect();
  const x = Math.round(((e.clientX - rect.left) / rect.width) * previewCanvas.width);
  const y = Math.round(((e.clientY - rect.top) / rect.height) * previewCanvas.height);
  const idx = (clamp(y, 0, previewCanvas.height - 1) * previewCanvas.width + clamp(x, 0, previewCanvas.width - 1)) * 4;
  const r = rawFrameData.data[idx];
  const g = rawFrameData.data[idx + 1];
  const b = rawFrameData.data[idx + 2];
  setKeyColor([r, g, b]);
});

function setKeyColor(rgb: [number, number, number]): void {
  state.keyColor = rgb;
  const hex = rgbToHex(...rgb);
  swatch.style.background = hex;
  swatchHex.textContent = hex;
  convertBtn.disabled = !state.file;
  renderPreviewWithKey();
}

// ---------------------------------------------------------------------
// Live "what will be removed" preview (checkerboard = transparent)
// ---------------------------------------------------------------------

function colorDistance(r: number, g: number, b: number, key: [number, number, number]): number {
  const dr = r - key[0];
  const dg = g - key[1];
  const db = b - key[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

// Applies chroma key to a copy of `src` and paints result into `destCtx`.
// Returns nothing; mutates a working copy so the original frame data is safe.
function applyChromaKey(
  src: ImageData,
  key: [number, number, number],
  tolerancePct: number,
  featherPct: number
): ImageData {
  const out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
  const data = out.data;
  // Map 0-100 UI sliders onto a useful distance range in RGB space (max ~441).
  const hardCut = (tolerancePct / 100) * 200;
  const featherRange = (featherPct / 100) * 120 + 1;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const dist = colorDistance(r, g, b, key);

    if (dist <= hardCut) {
      data[i] = MAGIC_TRANSPARENT[0];
      data[i + 1] = MAGIC_TRANSPARENT[1];
      data[i + 2] = MAGIC_TRANSPARENT[2];
      data[i + 3] = 255;
    } else if (dist <= hardCut + featherRange) {
      // Blend toward the magic color across the feather band so edges
      // don't look hard-cut. GIF only supports binary transparency, so
      // anything past the halfway point of the band still gets cut.
      const t = (dist - hardCut) / featherRange;
      if (t < 0.5) {
        data[i] = MAGIC_TRANSPARENT[0];
        data[i + 1] = MAGIC_TRANSPARENT[1];
        data[i + 2] = MAGIC_TRANSPARENT[2];
        data[i + 3] = 255;
      }
    }
  }
  return out;
}

function renderPreviewWithKey(): void {
  if (!rawFrameData) return;
  const w = previewCanvas.width;
  const h = previewCanvas.height;

  if (!state.keyColor) {
    previewCtx.putImageData(rawFrameData, 0, 0);
    return;
  }
  const keyed = applyChromaKey(rawFrameData, state.keyColor, state.tolerance, state.feather);

  // Draw checkerboard first, then composite keyed pixels (skip magic color).
  drawCheckerboard(previewCtx, w, h);
  for (let i = 0; i < keyed.data.length; i += 4) {
    const r = keyed.data[i];
    const g = keyed.data[i + 1];
    const b = keyed.data[i + 2];
    if (r === MAGIC_TRANSPARENT[0] && g === MAGIC_TRANSPARENT[1] && b === MAGIC_TRANSPARENT[2]) {
      keyed.data[i + 3] = 0;
    }
  }
  const bitmap = document.createElement("canvas");
  bitmap.width = w;
  bitmap.height = h;
  bitmap.getContext("2d")!.putImageData(keyed, 0, 0);
  previewCtx.drawImage(bitmap, 0, 0);
}

function drawCheckerboard(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const size = 12;
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      const even = ((x / size) + (y / size)) % 2 === 0;
      ctx.fillStyle = even ? "#2a2d34" : "#1c1e23";
      ctx.fillRect(x, y, size, size);
    }
  }
}

// ---------------------------------------------------------------------
// Slider wiring
// ---------------------------------------------------------------------

function wireSlider(
  slider: HTMLInputElement,
  label: HTMLSpanElement,
  onChange: (n: number) => void,
  suffix = ""
): void {
  const update = () => {
    label.textContent = `${slider.value}${suffix}`;
    onChange(Number(slider.value));
  };
  slider.addEventListener("input", update);
  update();
}

wireSlider(toleranceSlider, toleranceVal, (n) => {
  state.tolerance = n;
  renderPreviewWithKey();
});
wireSlider(featherSlider, featherVal, (n) => {
  state.feather = n;
  renderPreviewWithKey();
});
wireSlider(fpsSlider, fpsVal, (n) => (state.fps = n), " fps");
wireSlider(widthSlider, widthVal, (n) => (state.maxWidth = n), "px");
wireSlider(qualitySlider, qualityVal, (n) => (state.quality = n));

// ---------------------------------------------------------------------
// Conversion: walk the video, key each frame, encode as GIF
// ---------------------------------------------------------------------

convertBtn.addEventListener("click", () => {
  void convert();
});

async function convert(): Promise<void> {
  if (!state.file || !state.keyColor) return;
  convertBtn.disabled = true;
  progressWrap.hidden = false;
  progressBar.style.width = "0%";
  progressLabel.textContent = "Reading video…";
  setStatus("Converting…", "busy");

  try {
    await runConversion();
  } catch (err) {
    console.error(err);
    setStatus(`Conversion failed: ${err instanceof Error ? err.message : String(err)}`, "error");
    convertBtn.disabled = false;
  }
}

async function runConversion(): Promise<void> {
  const keyColor = state.keyColor!;
  const duration = sourceVideo.duration;
  if (!isFinite(duration) || duration <= 0) {
    setStatus("Couldn't read a duration for this video.", "error");
    convertBtn.disabled = false;
    return;
  }

  const scale = Math.min(1, state.maxWidth / sourceVideo.videoWidth);
  const outW = Math.max(1, Math.round(sourceVideo.videoWidth * scale));
  const outH = Math.max(1, Math.round(sourceVideo.videoHeight * scale));

  const work = document.createElement("canvas");
  work.width = outW;
  work.height = outH;
  const workCtx = work.getContext("2d", { willReadFrequently: true })!;

  const workerBlobUrl = URL.createObjectURL(
    new Blob([GIF_WORKER_SRC], { type: "application/javascript" })
  );

  const gif = new GIF({
    workers: 2,
    quality: state.quality,
    workerScript: workerBlobUrl,
    width: outW,
    height: outH,
    transparent: MAGIC_HEX_GIFJS,
    dither: false,
    repeat: 0,
  });

  const frameDelay = Math.round(1000 / state.fps);
  const totalFrames = Math.max(1, Math.floor(duration * state.fps));

  for (let i = 0; i < totalFrames; i++) {
    const t = Math.min(duration - 1e-3, i / state.fps);
    await seekTo(sourceVideo, t);
    workCtx.drawImage(sourceVideo, 0, 0, outW, outH);
    const frame = workCtx.getImageData(0, 0, outW, outH);
    const keyed = applyChromaKey(frame, keyColor, state.tolerance, state.feather);
    workCtx.putImageData(keyed, 0, 0);
    gif.addFrame(work, { delay: frameDelay, copy: true });

    const pct = Math.round(((i + 1) / totalFrames) * 45); // reading = first 45%
    progressBar.style.width = `${pct}%`;
    progressLabel.textContent = `Reading frame ${i + 1} / ${totalFrames}`;
  }

  gif.on("progress", (p: number) => {
    const pct = 45 + Math.round(p * 55); // encoding = remaining 55%
    progressBar.style.width = `${pct}%`;
    progressLabel.textContent = `Encoding GIF… ${Math.round(p * 100)}%`;
  });

  gif.on("finished", (blob: Blob) => {
    progressBar.style.width = "100%";
    progressLabel.textContent = "Done";
    downloadBlob(blob, `${baseName(state.file!.name)}.gif`);
    setStatus("Saved. Check your downloads folder.", "ok");
    convertBtn.disabled = false;
    URL.revokeObjectURL(workerBlobUrl);
  });

  gif.render();
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
