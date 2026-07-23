import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, 'output');
const WIDTH = 1920;
const HEIGHT = 1080;

/**
 * Combines a static image and an audio track into an H.264 MP4, sized 1920x1080
 * by default, with video duration matching the audio length.
 * @param {string} imagePath - path to a PNG/JPG image
 * @param {string} audioPath - path to a WAV/MP3 audio file
 * @param {{ outputPath?: string, width?: number, height?: number, maxDurationSeconds?: number, darken?: number }} [options]
 * @returns {Promise<string>} path to the generated MP4
 */
export async function generateVideo(imagePath, audioPath, options = {}) {
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Image not found: ${imagePath}`);
  }
  if (!fs.existsSync(audioPath)) {
    throw new Error(`Audio not found: ${audioPath}`);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const targetPath = options.outputPath || path.join(OUTPUT_DIR, 'video.mp4');
  const width = options.width || WIDTH;
  const height = options.height || HEIGHT;
  const darken = options.darken ?? 0.9;

  const args = [
    '-y',
    '-loop', '1',
    '-i', imagePath,
    '-i', audioPath,
    '-c:v', 'libx264',
    '-tune', 'stillimage',
    '-pix_fmt', 'yuv420p',
    '-vf', `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,colorchannelmixer=rr=${darken}:gg=${darken}:bb=${darken}`,
    '-af', 'volume=0.6',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
  ];

  if (options.maxDurationSeconds) {
    args.push('-t', String(options.maxDurationSeconds));
  }

  args.push(targetPath);

  await new Promise((resolve, reject) => {
    execFile('ffmpeg', args, (error, stdout, stderr) => {
      if (error) {
        const tail = stderr ? stderr.slice(-2000) : error.message;
        reject(new Error(`ffmpeg failed: ${tail}`));
        return;
      }
      resolve();
    });
  });

  return targetPath;
}

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      result[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { image, audio, output } = parseArgs(process.argv.slice(2));
  generateVideo(image, audio, { outputPath: output })
    .then((outputPath) => console.log(`Video saved to ${outputPath}`))
    .catch((error) => {
      console.error('Failed to generate video:', error);
      process.exitCode = 1;
    });
}
