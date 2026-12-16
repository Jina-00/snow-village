import { renderer } from './scene';
import { renderFrame } from './post';
import type { Downloads } from './state';
import { toast } from './ui';
import { sfx } from './audio';
import { track } from './track';

let downloads: Downloads | null | undefined; // undefined = not asked yet
export async function initCapture() {
  if (window.claude?.use) { try { downloads = await window.claude.use('downloads'); } catch { downloads = null; } }
  else downloads = null;
}

/** Render a frame, stamp a small caption and hand the PNG to the viewer. */
export function takePhoto() {
  renderFrame(); // read back in the same task, so no preserveDrawingBuffer needed
  const src = renderer.domElement, out = document.createElement('canvas');
  out.width = src.width; out.height = src.height;
  const x = out.getContext('2d')!;
  x.drawImage(src, 0, 0);
  const s = out.width / innerWidth, pad = 16 * s;
  const date = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  x.font = `600 ${18 * s}px "Pretendard Variable", Pretendard, sans-serif`; x.textBaseline = 'bottom';
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 6 * s;
  x.fillStyle = '#eef3fb'; x.fillText(`눈사람 마을 · ${date}`, pad, out.height - pad);
  sfx.shutter();
  out.toBlob(async blob => {
    if (!blob) { track('photo_taken', { is_saved: false }); toast('사진을 만들지 못했어.'); return; }
    const filename = `snowman-${new Date().toISOString().slice(0, 10)}.png`;
    if (downloads) {
      try { await downloads.save({ filename, data: blob }); track('photo_taken', { is_saved: true }); toast('사진을 저장했어!'); }
      catch (e: any) { track('photo_taken', { is_saved: false }); if (e?.code !== 'declined') toast('이 화면에서는 사진을 저장할 수 없어.'); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    track('photo_taken', { is_saved: true });
    toast('사진을 저장했어!');
  }, 'image/png');
}
