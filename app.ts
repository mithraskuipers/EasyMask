// Chroma Key -> Transparent GIF / PNG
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

type MediaType = "video" | "image";

interface State {
  file: File | null;
  mediaType: MediaType | null;
  mediaUrl: string | null;
  keyColor: [number, number, number] | null;
  tolerance: number; // 0-100
  feather: number; // 0-100, softens the edge of the key
  fps: number;
  maxWidth: number;
  quality: number; // gif.js quality, lower = better/slower
  glow: boolean; // optional colored halo, hides rough cutout edges
  glowStrength: number; // 0-100
  previewBg: "checker" | "white" | "black" | "keycolor" | "custom"; // preview-only backdrop
  previewBgCustom: string; // hex, used when previewBg === "custom"
}

const state: State = {
  file: null,
  mediaType: null,
  mediaUrl: null,
  keyColor: null,
  tolerance: 28,
  feather: 12,
  fps: 12,
  maxWidth: 480,
  quality: 8,
  glow: false,
  glowStrength: 40,
  previewBg: "checker",
  previewBgCustom: "#3355ff",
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

const glowToggle = $<HTMLInputElement>("glowToggle");
const glowStrengthSlider = $<HTMLInputElement>("glowStrength");
const glowStrengthVal = $<HTMLSpanElement>("glowStrengthVal");

const bgSwatchBtns = Array.from(
  document.querySelectorAll<HTMLButtonElement>(".bgSwatchBtn[data-bg]")
);
const bgSwatchKeyPreview = $<HTMLSpanElement>("bgSwatchKeyPreview");
const bgCustomColor = $<HTMLInputElement>("bgCustomColor");

const fpsQualityGroup = $<HTMLDivElement>("fpsQualityGroup");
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

let rawFrameData: ImageData | null = null; // first-frame/image pixels, undisturbed
let sourceImageEl: HTMLImageElement | null = null;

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

function detectMediaType(file: File): MediaType | null {
  if (file.type.includes("video") || /\.mp4$/i.test(file.name)) return "video";
  if (file.type.startsWith("image/") || /\.(png|jpe?g|webp|bmp)$/i.test(file.name)) return "image";
  return null;
}

function loadFile(file: File): void {
  const mediaType = detectMediaType(file);
  if (!mediaType) {
    setStatus("That doesn't look like a video or image file. Drop an .mp4 or an image instead.", "error");
    return;
  }

  state.file = file;
  state.mediaType = mediaType;
  state.keyColor = null;
  rawFrameData = null;
  sourceImageEl = null;
  swatch.style.background = "transparent";
  swatchHex.textContent = "none picked yet";
  fileNameEl.textContent = file.name;

  if (state.mediaUrl) URL.revokeObjectURL(state.mediaUrl);
  state.mediaUrl = URL.createObjectURL(file);

  convertBtn.disabled = true;
  dropzone.classList.add("hasFile");

  // fps/quality only make sense for GIF (video) output.
  fpsQualityGroup.hidden = mediaType === "image";
  convertBtn.textContent = mediaType === "video" ? "Convert & save as GIF" : "Remove background & save as PNG";

  if (mediaType === "video") {
    sourceVideo.src = state.mediaUrl;
    setStatus("Loading first frame…", "busy");
  } else {
    setStatus("Loading image…", "busy");
    const img = new Image();
    img.onload = () => {
      sourceImageEl = img;
      drawFirstImageFrame();
      setStatus("Image loaded. Pick the color you want to remove.", "idle");
    };
    img.onerror = () => {
      setStatus("Couldn't load that image.", "error");
    };
    img.src = state.mediaUrl;
  }
}

sourceVideo.addEventListener("loadeddata", async () => {
  if (state.mediaType !== "video") return;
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

function drawFirstImageFrame(): void {
  if (!sourceImageEl) return;
  const iw = sourceImageEl.naturalWidth;
  const ih = sourceImageEl.naturalHeight;
  previewCanvas.width = iw;
  previewCanvas.height = ih;
  previewCtx.drawImage(sourceImageEl, 0, 0, iw, ih);
  rawFrameData = previewCtx.getImageData(0, 0, iw, ih);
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
  bgSwatchKeyPreview.style.background = hex;
  (bgSwatchKeyPreview.closest("button") as HTMLButtonElement | null)?.removeAttribute("disabled");
  convertBtn.disabled = !state.file;
  renderPreviewWithKey();
}

// ---------------------------------------------------------------------
// Chroma key core: continuous alpha mask (used for preview, PNG and,
// after binarizing, GIF frames too)
// ---------------------------------------------------------------------

function colorDistance(r: number, g: number, b: number, key: [number, number, number]): number {
  const dr = r - key[0];
  const dg = g - key[1];
  const db = b - key[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

// Applies chroma key to a copy of `src`, producing a *real* alpha channel
// (not gif.js's binary color-key trick). Fully transparent inside the hard
// cut, a smooth ramp across the feather band, fully opaque beyond it.
function applyChromaKeyAlpha(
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
      data[i + 3] = 0;
    } else if (dist <= hardCut + featherRange) {
      const t = (dist - hardCut) / featherRange; // 0 (fully keyed) -> 1 (fully opaque)
      data[i + 3] = Math.round(t * 255);
    }
    // else: beyond the feather band, leave the original (opaque) alpha alone.
  }
  return out;
}

// The cut-out subject on its own transparent canvas.
function buildSubjectCanvas(
  raw: ImageData,
  key: [number, number, number],
  tolerancePct: number,
  featherPct: number
): HTMLCanvasElement {
  const alphaData = applyChromaKeyAlpha(raw, key, tolerancePct, featherPct);
  const c = document.createElement("canvas");
  c.width = raw.width;
  c.height = raw.height;
  c.getContext("2d")!.putImageData(alphaData, 0, 0);
  return c;
}

// A soft, blurred halo shaped like the subject but filled with the removed
// key color - this is what hides rough/jagged cutout edges.
function buildGlowCanvas(
  subjectCanvas: HTMLCanvasElement,
  keyColor: [number, number, number],
  strengthPct: number
): HTMLCanvasElement {
  const w = subjectCanvas.width;
  const h = subjectCanvas.height;
  const keyHex = rgbToHex(...keyColor);

  // Silhouette: same alpha shape as the subject, flat-filled with the key color.
  const silhouette = document.createElement("canvas");
  silhouette.width = w;
  silhouette.height = h;
  const sCtx = silhouette.getContext("2d")!;
  sCtx.drawImage(subjectCanvas, 0, 0);
  sCtx.globalCompositeOperation = "source-in";
  sCtx.fillStyle = keyHex;
  sCtx.fillRect(0, 0, w, h);
  sCtx.globalCompositeOperation = "source-over";

  // Blur the silhouette so it spreads into a soft halo past the subject edge.
  const blurPx = 2 + (strengthPct / 100) * 28; // ~2-30px
  const glow = document.createElement("canvas");
  glow.width = w;
  glow.height = h;
  const gCtx = glow.getContext("2d")!;
  gCtx.filter = `blur(${blurPx}px)`;
  gCtx.drawImage(silhouette, 0, 0);
  gCtx.filter = "none";

  return glow;
}

// Full pipeline: subject cutout + optional colored glow, composited onto a
// transparent canvas. Used by the live preview, GIF frame export and PNG
// export alike, so all three always match.
function renderKeyedComposite(
  raw: ImageData,
  key: [number, number, number],
  tolerancePct: number,
  featherPct: number,
  glowEnabled: boolean,
  glowStrengthPct: number
): HTMLCanvasElement {
  const subject = buildSubjectCanvas(raw, key, tolerancePct, featherPct);
  const out = document.createElement("canvas");
  out.width = raw.width;
  out.height = raw.height;
  const ctx = out.getContext("2d")!;

  if (glowEnabled) {
    const glow = buildGlowCanvas(subject, key, glowStrengthPct);
    const glowOpacity = 0.55 + (glowStrengthPct / 100) * 0.45; // 0.55-1.0
    ctx.globalAlpha = glowOpacity;
    ctx.drawImage(glow, 0, 0);
    ctx.globalAlpha = 1;
  }

  ctx.drawImage(subject, 0, 0);
  return out;
}

// gif.js only supports binary transparency (via color-keying, not real
// alpha). A flat 50% cutoff turns any smooth gradient - most importantly the
// blurred glow - into a hard-edged, flat-colored blob. Ordered (Bayer 4x4)
// dithering instead scatters the opaque/transparent decision per pixel with
// a density that tracks the original alpha, so a fade reads as a fading
// stipple instead of a cliff. The pattern is fixed to pixel position (not
// randomized per frame), so it stays stable across frames instead of
// flickering/sparkling during playback.
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function binarizeForGif(img: ImageData): void {
  const data = img.data;
  const width = img.width;
  for (let i = 0; i < data.length; i += 4) {
    const pixelIndex = i / 4;
    const x = pixelIndex % width;
    const y = Math.floor(pixelIndex / width);
    // Each Bayer cell maps to an evenly-spaced threshold in (0, 1).
    const threshold = (BAYER_4X4[y % 4][x % 4] + 0.5) / 16;
    const alpha01 = data[i + 3] / 255;

    if (alpha01 < threshold) {
      data[i] = MAGIC_TRANSPARENT[0];
      data[i + 1] = MAGIC_TRANSPARENT[1];
      data[i + 2] = MAGIC_TRANSPARENT[2];
    }
    data[i + 3] = 255;
  }
}

// ---------------------------------------------------------------------
// Live "what will be removed" preview (checkerboard = transparent)
// ---------------------------------------------------------------------

function renderPreviewWithKey(): void {
  if (!rawFrameData) return;
  const w = previewCanvas.width;
  const h = previewCanvas.height;

  if (!state.keyColor) {
    previewCtx.putImageData(rawFrameData, 0, 0);
    return;
  }

  drawPreviewBackground(previewCtx, w, h);
  const composite = renderKeyedComposite(
    rawFrameData,
    state.keyColor,
    state.tolerance,
    state.feather,
    state.glow,
    state.glowStrength
  );
  previewCtx.drawImage(composite, 0, 0);
}

// Test-only backdrop behind the preview cutout - lets you check the edges
// (and the glow) against whatever background you actually plan to use.
// Purely cosmetic: never affects the exported GIF/PNG, which stay transparent.
function drawPreviewBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  switch (state.previewBg) {
    case "white":
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      break;
    case "black":
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      break;
    case "keycolor":
      ctx.fillStyle = state.keyColor ? rgbToHex(...state.keyColor) : "#000000";
      ctx.fillRect(0, 0, w, h);
      break;
    case "custom":
      ctx.fillStyle = state.previewBgCustom;
      ctx.fillRect(0, 0, w, h);
      break;
    case "checker":
    default:
      drawCheckerboard(ctx, w, h);
      break;
  }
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

function setPreviewBg(bg: State["previewBg"]): void {
  state.previewBg = bg;
  bgSwatchBtns.forEach((b) => b.classList.toggle("active", b.dataset.bg === bg));
  bgCustomColor.classList.toggle("active", bg === "custom");
  renderPreviewWithKey();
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
wireSlider(glowStrengthSlider, glowStrengthVal, (n) => {
  state.glowStrength = n;
  renderPreviewWithKey();
});
wireSlider(fpsSlider, fpsVal, (n) => (state.fps = n), " fps");
wireSlider(widthSlider, widthVal, (n) => (state.maxWidth = n), "px");
wireSlider(qualitySlider, qualityVal, (n) => (state.quality = n));

glowToggle.addEventListener("change", () => {
  state.glow = glowToggle.checked;
  glowStrengthSlider.disabled = !state.glow;
  renderPreviewWithKey();
});
glowStrengthSlider.disabled = !state.glow;

bgSwatchBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const bg = btn.dataset.bg as State["previewBg"] | undefined;
    if (bg) setPreviewBg(bg);
  });
});
bgCustomColor.addEventListener("input", () => {
  state.previewBgCustom = bgCustomColor.value;
  setPreviewBg("custom");
});
setPreviewBg(state.previewBg); // sync active-swatch styling on load

// ---------------------------------------------------------------------
// Conversion
// ---------------------------------------------------------------------

convertBtn.addEventListener("click", () => {
  void convert();
});

async function convert(): Promise<void> {
  if (!state.file || !state.keyColor) return;
  convertBtn.disabled = true;
  progressWrap.hidden = false;
  progressBar.style.width = "0%";
  progressLabel.textContent = state.mediaType === "video" ? "Reading video…" : "Preparing image…";
  setStatus("Converting…", "busy");

  try {
    if (state.mediaType === "video") {
      await runVideoConversion();
    } else {
      await runImageConversion();
    }
  } catch (err) {
    console.error(err);
    setStatus(`Conversion failed: ${err instanceof Error ? err.message : String(err)}`, "error");
    convertBtn.disabled = false;
  }
}

// -------- Video -> GIF --------

async function runVideoConversion(): Promise<void> {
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

    const composite = renderKeyedComposite(
      frame,
      keyColor,
      state.tolerance,
      state.feather,
      state.glow,
      state.glowStrength
    );
    const compositeData = composite.getContext("2d")!.getImageData(0, 0, outW, outH);
    binarizeForGif(compositeData);
    workCtx.putImageData(compositeData, 0, 0);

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

// -------- Still image -> PNG --------

async function runImageConversion(): Promise<void> {
  if (!sourceImageEl || !state.keyColor) {
    convertBtn.disabled = false;
    return;
  }

  progressLabel.textContent = "Removing background…";
  progressBar.style.width = "30%";

  const iw = sourceImageEl.naturalWidth;
  const ih = sourceImageEl.naturalHeight;
  const scale = Math.min(1, state.maxWidth / iw);
  const outW = Math.max(1, Math.round(iw * scale));
  const outH = Math.max(1, Math.round(ih * scale));

  const work = document.createElement("canvas");
  work.width = outW;
  work.height = outH;
  const workCtx = work.getContext("2d", { willReadFrequently: true })!;
  workCtx.drawImage(sourceImageEl, 0, 0, outW, outH);
  const frame = workCtx.getImageData(0, 0, outW, outH);

  progressBar.style.width = "60%";
  progressLabel.textContent = "Rendering…";

  // Real (non-binary) alpha, since PNG - unlike GIF - supports full transparency.
  const composite = renderKeyedComposite(
    frame,
    state.keyColor,
    state.tolerance,
    state.feather,
    state.glow,
    state.glowStrength
  );

  composite.toBlob((blob) => {
    if (!blob) {
      setStatus("Could not create the PNG.", "error");
      convertBtn.disabled = false;
      return;
    }
    progressBar.style.width = "100%";
    progressLabel.textContent = "Done";
    downloadBlob(blob, `${baseName(state.file!.name)}.png`);
    setStatus("Saved. Check your downloads folder.", "ok");
    convertBtn.disabled = false;
  }, "image/png");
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
