import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, 'output');
const WIDTH = 1280;
const HEIGHT = 720;

/**
 * Renders /thumbnail with the given data and saves a 1280x720 PNG.
 * @param {{ title?: string, subtitle?: string, background?: string, sign?: string, highlight?: string, highlightColor?: string, badgeImage?: string, layout?: object, baseUrl?: string, outputPath?: string }} data
 * @returns {Promise<string>} path to the generated PNG
 */
export async function generateThumbnail(data = {}) {
  const {
    title,
    subtitle,
    background,
    sign,
    highlight,
    highlightColor,
    badgeImage,
    layout,
    baseUrl = process.env.THUMBNAIL_BASE_URL || 'http://localhost:5173',
    outputPath,
  } = data;

  const params = new URLSearchParams();
  if (title) params.set('title', title);
  if (subtitle) params.set('subtitle', subtitle);
  if (background) params.set('background', background);
  if (sign) params.set('sign', sign);
  if (highlight) params.set('highlight', highlight);
  if (highlightColor) params.set('highlightColor', highlightColor);
  if (badgeImage) params.set('badgeImage', badgeImage);
  if (layout) params.set('layout', JSON.stringify(layout));

  const url = `${baseUrl.replace(/\/$/, '')}/thumbnail?${params.toString()}`;

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const targetPath = outputPath || path.join(OUTPUT_DIR, 'thumbnail.png');

  const browser = await puppeteer.launch({ headless: 'new' });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: 'networkidle0' });

    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener('load', resolve);
                img.addEventListener('error', resolve);
              }),
        ),
      );
    });

    await page.screenshot({
      path: targetPath,
      clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
    });
  } finally {
    await browser.close();
  }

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
  generateThumbnail(parseArgs(process.argv.slice(2)))
    .then((outputPath) => console.log(`Thumbnail saved to ${outputPath}`))
    .catch((error) => {
      console.error('Failed to generate thumbnail:', error);
      process.exitCode = 1;
    });
}
