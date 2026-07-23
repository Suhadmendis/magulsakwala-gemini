import { useEffect, useRef, useState } from 'react';
import ZodiacIcon from './zodiacIcons.jsx';

const ZODIAC_KEYS = new Set([
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
]);

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const DEFAULT_LAYOUT = {
  background: { x: 0, y: 0, scale: 1 },
  title: { x: 56, y: 40, fontSize: 120 },
  subtitle: { x: 56, y: 616, fontSize: 34 },
  badge: { x: 530, y: 40, size: 220 },
};

const styles = {
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    transformOrigin: 'top left',
    overflow: 'hidden',
    background: 'radial-gradient(ellipse 70% 60% at 50% 20%, #2a2140 0%, #0c0e13 70%)',
    fontFamily: "'Gemunu Libre', sans-serif",
  },
  backgroundLayer: {
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
  },
  backgroundImg: (layout) => ({
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: `translate(-50%, -50%) translate(${layout.x}px, ${layout.y}px) scale(${layout.scale})`,
  }),
  scrim: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    background:
      'linear-gradient(90deg, rgba(12,14,19,0.85) 0%, rgba(12,14,19,0.55) 45%, rgba(12,14,19,0) 80%)',
  },
  zodiacBadge: (layout) => ({
    position: 'absolute',
    left: layout.x,
    top: layout.y,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: layout.size,
    height: layout.size,
  }),
  imageBadge: (layout) => ({
    position: 'absolute',
    left: layout.x,
    top: layout.y,
    width: layout.size,
    height: layout.size,
    borderRadius: '50%',
    overflow: 'hidden',
  }),
  imageBadgeImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  title: (layout) => ({
    position: 'absolute',
    left: layout.x,
    top: layout.y,
    right: CANVAS_WIDTH * 0.3,
    margin: 0,
    fontFamily: "'Gemunu Libre', sans-serif",
    fontSize: layout.fontSize,
    fontWeight: 900,
    lineHeight: 1.02,
    textTransform: 'uppercase',
    color: '#ffffff',
    textShadow:
      '0 8px 0 rgba(0,0,0,0.9), 0 16px 28px rgba(0,0,0,0.75), 0 32px 64px rgba(0,0,0,0.85)',
    WebkitTextStroke: '9px rgba(0,0,0,0.45)',
  }),
  titleHighlight: (color) => ({
    display: 'block',
    fontSize: '2em',
    fontWeight: 800,
    lineHeight: 1,
    marginBottom: '0.15em',
    color,
  }),
  subtitle: (layout) => ({
    position: 'absolute',
    left: layout.x,
    top: layout.y,
    right: 56,
    margin: 0,
    fontSize: layout.fontSize,
    fontWeight: 600,
    letterSpacing: '0.02em',
    color: '#e8895a',
    textShadow: '0 3px 12px rgba(0,0,0,0.6)',
  }),
  dragLayer: {
    position: 'absolute',
    inset: 0,
    cursor: 'grab',
  },
};

/**
 * Renders the 1280x720 thumbnail design, auto-scaled to fill its parent container.
 * Parent should set an explicit size (e.g. width:100% + aspect-ratio:16/9).
 *
 * Pass `editable` + `onLayoutChange` to make the background/title/subtitle/badge
 * draggable directly on the canvas; positions/sizes live in `layout` (see
 * DEFAULT_LAYOUT for shape), owned by the caller so drags can update shared state.
 *
 * Pass `highlight` (a substring of `title`) to render that word bolder and in
 * the accent color, e.g. the lagna name within a Sinhala title.
 */
export default function ThumbnailCanvas({ title, subtitle, background, sign, highlight, highlightColor = '#e8895a', badgeImage, layout, editable = false, onLayoutChange }) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const dragRef = useRef(null);

  const resolvedLayout = {
    background: { ...DEFAULT_LAYOUT.background, ...layout?.background },
    title: { ...DEFAULT_LAYOUT.title, ...layout?.title },
    subtitle: { ...DEFAULT_LAYOUT.subtitle, ...layout?.subtitle },
    badge: { ...DEFAULT_LAYOUT.badge, ...layout?.badge },
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateScale = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height) {
        setScale(Math.min(width / CANVAS_WIDTH, height / CANVAS_HEIGHT));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!editable) return undefined;

    function handlePointerMove(e) {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = (e.clientX - drag.startX) / (scale || 1);
      const dy = (e.clientY - drag.startY) / (scale || 1);
      onLayoutChange?.(drag.part, { ...drag.origin, x: drag.origin.x + dx, y: drag.origin.y + dy });
    }

    function handlePointerUp() {
      dragRef.current = null;
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [editable, scale, onLayoutChange]);

  function startDrag(part, origin) {
    return (e) => {
      if (!editable) return;
      e.preventDefault();
      e.stopPropagation();
      dragRef.current = { part, origin, startX: e.clientX, startY: e.clientY };
    };
  }

  const zodiacKey = (sign || '').toLowerCase();
  const hasZodiac = ZODIAC_KEYS.has(zodiacKey);

  function renderTitle() {
    const text = title || 'Your Title Here';
    if (!highlight) return text;

    const index = text.indexOf(highlight);
    if (index === -1) return text;

    return (
      <>
        {text.slice(0, index)}
        <span style={styles.titleHighlight(highlightColor)}>{highlight}</span>
        {text.slice(index + highlight.length)}
      </>
    );
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div style={{ ...styles.root, transform: `scale(${scale})` }}>
        <div
          style={{ ...styles.backgroundLayer, cursor: editable ? 'grab' : undefined }}
          onPointerDown={startDrag('background', resolvedLayout.background)}
        >
          {background && <img src={background} alt="" style={styles.backgroundImg(resolvedLayout.background)} />}
        </div>
        <div style={styles.scrim} />
        {badgeImage ? (
          <div
            style={{ ...styles.imageBadge(resolvedLayout.badge), cursor: editable ? 'grab' : undefined }}
            onPointerDown={startDrag('badge', resolvedLayout.badge)}
          >
            <img src={badgeImage} alt="" style={styles.imageBadgeImg} />
          </div>
        ) : (
          hasZodiac && (
            <div
              style={{ ...styles.zodiacBadge(resolvedLayout.badge), cursor: editable ? 'grab' : undefined }}
              onPointerDown={startDrag('badge', resolvedLayout.badge)}
            >
              <ZodiacIcon sign={zodiacKey} size={resolvedLayout.badge.size * 0.6} color="#ffffff" />
            </div>
          )
        )}
        <h1
          style={{ ...styles.title(resolvedLayout.title), cursor: editable ? 'grab' : undefined }}
          onPointerDown={startDrag('title', resolvedLayout.title)}
        >
          {renderTitle()}
        </h1>
        {subtitle && (
          <p
            style={{ ...styles.subtitle(resolvedLayout.subtitle), cursor: editable ? 'grab' : undefined }}
            onPointerDown={startDrag('subtitle', resolvedLayout.subtitle)}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
