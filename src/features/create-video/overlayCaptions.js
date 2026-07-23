import { execFile } from 'node:child_process';

export function getDuration(filePath) {
  return new Promise((resolve, reject) => {
    execFile(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath],
      (error, stdout) => {
        if (error) {
          reject(new Error(`ffprobe failed: ${error.message}`));
          return;
        }
        resolve(parseFloat(stdout.trim()));
      }
    );
  });
}

/**
 * Overlays a sequence of caption PNGs onto a video, each shown for its own
 * time window (captions are stacked back-to-back across the video's duration),
 * fading in/out at the edges of each window.
 * @param {string} videoPath
 * @param {{ path: string, start: number, end: number }[]} captions
 * @param {string} outputPath
 * @param {{ position?: 'bottom' | 'center', fadeDuration?: number }} [options]
 */
export function overlayCaptions(videoPath, captions, outputPath, options = {}) {
  const overlayY = options.position === 'center' ? '(H-h)/2' : 'H-h-80';
  const fadeDuration = options.fadeDuration ?? 0.3;
  return new Promise((resolve, reject) => {
    const args = ['-y', '-i', videoPath];
    for (const caption of captions) {
      args.push('-loop', '1', '-i', caption.path);
    }

    let prevLabel = '0:v';
    const filterParts = captions.flatMap((caption, index) => {
      const fade = Math.min(fadeDuration, (caption.end - caption.start) / 2);
      const capLabel = `cap${index}`;
      const fadeFilter =
        `[${index + 1}:v]format=rgba,` +
        `fade=t=in:st=${caption.start}:d=${fade}:alpha=1,` +
        `fade=t=out:st=${caption.end - fade}:d=${fade}:alpha=1[${capLabel}]`;

      const outLabel = index === captions.length - 1 ? 'vout' : `v${index + 1}`;
      const overlayFilter = `[${prevLabel}][${capLabel}]overlay=(W-w)/2:${overlayY}:enable='between(t,${caption.start},${caption.end})'[${outLabel}]`;
      prevLabel = outLabel;
      return [fadeFilter, overlayFilter];
    });

    args.push(
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '[vout]',
      '-map',
      '0:a',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'copy',
      '-shortest',
      outputPath
    );

    execFile('ffmpeg', args, (error, stdout, stderr) => {
      if (error) {
        const tail = stderr ? stderr.slice(-2000) : error.message;
        reject(new Error(`ffmpeg overlay failed: ${tail}`));
        return;
      }
      resolve(outputPath);
    });
  });
}
