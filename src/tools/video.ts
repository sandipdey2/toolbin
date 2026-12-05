import { h, dropZone, button, field, select, statusBox, downloadBlob, formatBytes, baseName } from '../lib/dom';

export function videoToGif(root: HTMLElement) {
  const video = h('video', { class: 'video-preview', controls: true });
  video.setAttribute('playsinline', '');
  const st = statusBox();
  const start = h('input', { type: 'number', class: 'input', value: 0, min: 0, step: 0.1 });
  const end = h('input', { type: 'number', class: 'input', value: 2, min: 0, step: 0.1 });
  const fps = select([['5', '5 fps'], ['8', '8 fps'], ['10', '10 fps'], ['12', '12 fps']], '8');
  const width = select([['240', '240 px'], ['320', '320 px'], ['480', '480 px']], '320');
  let fileName = 'clip';

  const zone = dropZone({
    accept: 'video/*,.mp4,.webm,.mov', label: 'Drop a video (never uploaded)',
    onFiles: (f) => {
      const url = URL.createObjectURL(f[0]);
      video.src = url;
      fileName = baseName(f[0].name);
      video.onloadedmetadata = () => {
        start.value = '0';
        end.value = String(Math.min(3, video.duration || 3).toFixed(1));
        st.set(`${f[0].name} · ${video.duration.toFixed(1)}s · ${formatBytes(f[0].size)}`);
      };
    },
  });

  const run = button('Convert to GIF', async () => {
    if (!video.duration) return st.set('Choose a video first.', 'error');
    const t0 = Math.max(0, +start.value || 0);
    const t1 = Math.min(video.duration, +end.value || t0 + 1);
    if (t1 <= t0) return st.set('End time must be after the start.', 'error');
    if (t1 - t0 > 12) return st.set('Keep the clip at 12 seconds or shorter so the GIF stays manageable.', 'error');
    st.set('Encoding…');
    try {
      const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
      const targetW = +width.value;
      const rate = +fps.value;
      const frames = Math.max(1, Math.round((t1 - t0) * rate));
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const gif = GIFEncoder();
      for (let i = 0; i < frames; i++) {
        video.currentTime = t0 + i / rate;
        await new Promise<void>((res) => { const ev = () => { video.removeEventListener('seeked', ev); res(); }; video.addEventListener('seeked', ev); });
        const scale = targetW / video.videoWidth;
        canvas.width = targetW;
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const { data, width: w, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);
        gif.writeFrame(index, w, height, { palette, delay: Math.round(1000 / rate) });
        st.set(`Encoding frame ${i + 1} of ${frames}…`);
      }
      gif.finish();
      const bytes = gif.bytes();
      downloadBlob(new Uint8Array(bytes), `${fileName}.gif`, 'image/gif');
      st.set(`Done · ${formatBytes(bytes.length)} · ${frames} frames.`, 'ok');
    } catch (e) { st.set((e as Error).message, 'error'); }
  }, 'primary');

  root.append(zone, video, h('div', { class: 'controls' }, field('Start (s)', start), field('End (s)', end), field('Frame rate', fps), field('Width', width)), h('div', { class: 'btn-row' }, run), st.el,
    h('p', { class: 'muted small' }, 'Keep clips short. Longer or high-resolution videos can take a while and produce large GIFs.'));
}

export function videoThumbnail(root: HTMLElement) {
  const video = h('video', { class: 'video-preview', controls: true });
  const st = statusBox();
  const time = h('input', { type: 'number', class: 'input', value: 0, min: 0, step: 0.1 });
  const prev = h('div', { class: 'result-grid' });
  let fileName = 'frame';
  const zone = dropZone({
    accept: 'video/*,.mp4,.webm,.mov', label: 'Drop a video',
    onFiles: (f) => {
      video.src = URL.createObjectURL(f[0]);
      fileName = f[0].name.replace(/\.[^.]+$/, '');
      video.onloadedmetadata = () => st.set(`${f[0].name} · ${video.duration.toFixed(1)}s`);
    },
  });
  const capture = button('Capture frame', async () => {
    if (!video.videoWidth) return st.set('Choose a video first.', 'error');
    video.currentTime = Math.min(video.duration || 0, Math.max(0, +time.value || 0));
    await new Promise<void>((res) => { const ev = () => { video.removeEventListener('seeked', ev); res(); }; video.addEventListener('seeked', ev); });
    const c = document.createElement('canvas');
    c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext('2d')!.drawImage(video, 0, 0);
    c.toBlob((b) => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      prev.replaceChildren(h('figure', {}, h('img', { src: url, class: 'preview-img', alt: 'Thumbnail' }), h('figcaption', {}, `${c.width}×${c.height}`)), button('Download PNG', () => {
        const a = document.createElement('a'); a.href = url; a.download = `${fileName}-frame.png`; a.click();
      }, 'primary'));
      st.set('Captured.', 'ok');
    }, 'image/png');
  }, 'primary');
  root.append(zone, video, field('Time (seconds)', time), h('div', { class: 'btn-row' }, capture), st.el, prev);
}

export const mounts = { 'video-to-gif': videoToGif, 'video-thumbnail': videoThumbnail };
