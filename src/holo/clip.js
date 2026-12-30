// Films a few seconds of the screen: your camera, the holograms and the hands, flattened into one video on this device.
const TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
const type = typeof MediaRecorder !== 'undefined' && HTMLCanvasElement.prototype.captureStream && TYPES.find(t => MediaRecorder.isTypeSupported(t));
export const canFilm = !!type;
export class Clip {
  constructor(W, H) {
    const k = Math.min(2, 1280 / Math.max(W, H)), even = n => Math.max(2, Math.round(n * k / 2) * 2); this.c = document.createElement('canvas'); this.c.width = even(W); this.c.height = even(H); this.pen = this.c.getContext('2d', { alpha: false }); this.bits = []; this.from = performance.now();
    this.rec = new MediaRecorder(this.c.captureStream(30), { mimeType: type, videoBitsPerSecond: 8e6 }); this.rec.ondataavailable = e => { if (e.data.size) this.bits.push(e.data); }; this.rec.start();
  }
  get time() { return (performance.now() - this.from) / 1000; }
  draw(video, layers) {
    const p = this.pen, w = this.c.width, h = this.c.height; p.fillStyle = '#000'; p.fillRect(0, 0, w, h);
    if (video?.readyState > 1) { // mirrored, cropped and dimmed the way the page shows it
      const s = Math.max(w / video.videoWidth, h / video.videoHeight), vw = video.videoWidth * s, vh = video.videoHeight * s; p.save(); p.translate(w, 0); p.scale(-1, 1); p.drawImage(video, (w - vw) / 2, (h - vh) / 2, vw, vh); p.restore();
      p.globalCompositeOperation = 'saturation'; p.fillStyle = 'rgba(128,128,128,.75)'; p.fillRect(0, 0, w, h); p.globalCompositeOperation = 'source-over'; p.fillStyle = 'rgba(0,0,0,.55)'; p.fillRect(0, 0, w, h);
    }
    for (const l of layers) p.drawImage(l, 0, 0, w, h);
    const f = Math.round(Math.min(w, h) * .034); p.font = `650 ${f}px Bricolage, sans-serif`; p.textAlign = 'center'; p.fillStyle = 'rgba(255,255,255,.85)'; p.fillText('bm1x.github.io/holo', w / 2, h - f * 1.3);
  }
  stop() { return new Promise((yes, no) => { this.rec.onerror = no; this.rec.onstop = () => { const t = type.split(';')[0], b = new Blob(this.bits, { type: t }); b.size ? yes(new File([b], `hologram.${t.slice(6)}`, { type: t })) : no(new Error('empty clip')); }; this.rec.state === 'inactive' ? this.rec.onstop() : this.rec.stop(); for (const t of this.rec.stream.getTracks()) setTimeout(() => t.stop(), 500); }); }
}
