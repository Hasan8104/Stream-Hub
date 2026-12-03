import { Video } from '../types/video';

function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '_')
    .trim();
  return cleaned.slice(0, 72) || 'streamhub_video';
}

function extensionFromMime(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes('mp4')) return 'mp4';
  if (lower.includes('webm')) return 'webm';
  if (lower.includes('quicktime') || lower.includes('mov')) return 'mov';
  if (lower.includes('ogg')) return 'ogv';
  return 'mp4';
}

function triggerBrowserSave(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadVideoFile(
  video: Video,
  onProgress?: (percent: number) => void
): Promise<'file' | 'opened-url'> {
  if (!video.videoUrl) {
    throw new Error('No downloadable video file URL');
  }

  onProgress?.(10);

  try {
    const resp = await fetch(video.videoUrl);
    if (!resp.ok) {
      throw new Error('Failed to fetch video file');
    }

    const totalBytes = Number(resp.headers.get('content-length') || 0);
    if (resp.body && totalBytes > 0) {
      const reader = resp.body.getReader();
      const chunks: BlobPart[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          onProgress?.(Math.min(99, Math.round((received / totalBytes) * 100)));
        }
      }

      const contentType = resp.headers.get('content-type') || 'video/mp4';
      const blob = new Blob(chunks, { type: contentType });
      const ext = extensionFromMime(contentType);
      const objectUrl = URL.createObjectURL(blob);
      onProgress?.(100);
      triggerBrowserSave(objectUrl, `${sanitizeFilename(video.title)}.${ext}`);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);
      return 'file';
    }

    const blob = await resp.blob();
    const ext = extensionFromMime(blob.type || 'video/mp4');
    const objectUrl = URL.createObjectURL(blob);
    onProgress?.(100);
    triggerBrowserSave(objectUrl, `${sanitizeFilename(video.title)}.${ext}`);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);
    return 'file';
  } catch {
    onProgress?.(100);
    triggerBrowserSave(video.videoUrl, `${sanitizeFilename(video.title)}.mp4`);
    return 'opened-url';
  }
}
