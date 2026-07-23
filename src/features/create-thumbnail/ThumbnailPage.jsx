import { useSearchParams } from 'react-router-dom';
import ThumbnailCanvas from './ThumbnailCanvas.jsx';

const viewportStyle = {
  position: 'fixed',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: '#000',
};

const frameStyle = {
  width: 'min(1280px, 100vw)',
  aspectRatio: '16 / 9',
};

export default function ThumbnailPage() {
  const [searchParams] = useSearchParams();

  const title = searchParams.get('title') || '';
  const subtitle = searchParams.get('subtitle') || '';
  const background = searchParams.get('background') || '';
  const sign = searchParams.get('sign') || '';
  const highlight = searchParams.get('highlight') || '';
  const highlightColor = searchParams.get('highlightColor') || undefined;
  const badgeImage = searchParams.get('badgeImage') || '';

  let layout;
  try {
    layout = JSON.parse(searchParams.get('layout') || 'null') || undefined;
  } catch {
    layout = undefined;
  }

  return (
    <div style={viewportStyle}>
      <div id="thumbnail-root" style={frameStyle}>
        <ThumbnailCanvas
          title={title}
          highlight={highlight}
          highlightColor={highlightColor}
          badgeImage={badgeImage}
          subtitle={subtitle}
          background={background}
          sign={sign}
          layout={layout}
        />
      </div>
    </div>
  );
}
