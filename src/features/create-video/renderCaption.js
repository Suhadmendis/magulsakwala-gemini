import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import { tokenizeCaption } from '../../shared/astroTerms.js';
import { computeAutoFontSize } from '../../shared/captionStyle.js';

const ASTRO_HIGHLIGHT_COLOR = '#ffd400';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EMBEDDED_FONTS = [
  { family: 'Tharu Digital Sansala', file: 'tharu_digital_sansala.ttf' },
  { family: 'FM Gemunu', file: 'fm_gemunu.ttf' },
  { family: 'Gemunu Libre', file: 'gemunu_libre.ttf', weight: '200 800' },
];
let embeddedFontFaces = null;
function getEmbeddedFontFaces() {
  if (embeddedFontFaces === null) {
    embeddedFontFaces = EMBEDDED_FONTS.map(({ family, file, weight }) => {
      const base64 = fs.readFileSync(path.join(__dirname, '../../assets/fonts', file)).toString('base64');
      const weightRule = weight ? ` font-weight: ${weight};` : '';
      return `@font-face { font-family: '${family}'; src: url(data:font/ttf;base64,${base64}) format('truetype');${weightRule} }`;
    }).join('\n');
  }
  return embeddedFontFaces;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renders a caption string as a transparent PNG (flat white text, astro terms
 * highlighted in gold), sized to sit near the bottom of a video of the given
 * dimensions.
 * @param {string} text
 * @param {string} outputPath
 * @param {{ width?: number, height?: number }} [options]
 */
export async function renderCaption(text, outputPath, options = {}) {
  const width = options.width || 1920;
  const height = options.height || 320;
  const baseFontSize = options.fontSize || Math.round(width * 0.11);
  const fontSize = computeAutoFontSize(baseFontSize, text);
  const fontFamily = options.fontFamily || "'Sinhala Sangam MN','Sinhala MN',sans-serif";
  const maxWidth = Math.round(width * 0.92);

  const captionHtml = tokenizeCaption(text)
    .map((token) =>
      token.isSpace || !token.isSpecial
        ? escapeHtml(token.text)
        : `<span style="color:${ASTRO_HIGHLIGHT_COLOR};">${escapeHtml(token.text)}</span>`
    )
    .join('');

  const browser = await puppeteer.launch({ headless: 'new' });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.setContent(`
      <html>
        <head><style>${getEmbeddedFontFaces()}</style></head>
        <body style="margin:0;width:${width}px;height:${height}px;display:flex;align-items:center;justify-content:center;background:transparent;">
          <div style="
            font-family:${fontFamily};
            font-weight:900;
            font-size:${fontSize}px;
            line-height:1.12;
            text-align:center;
            max-width:${maxWidth}px;
            padding:0 40px;
            box-sizing:border-box;
            word-wrap:break-word;
            color:#ffffff;
          ">${captionHtml}</div>
        </body>
      </html>
    `);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: outputPath, omitBackground: true });
  } finally {
    await browser.close();
  }

  return outputPath;
}
