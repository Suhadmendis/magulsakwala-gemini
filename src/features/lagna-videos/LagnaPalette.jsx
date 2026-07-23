import { LAGNAS } from './lagnas.js';

export default function LagnaPalette({ selected, onSelect }) {
  return (
    <div className="lagna-palette">
      {LAGNAS.map((lagna) => (
        <button
          type="button"
          key={lagna}
          className={`lagna-palette__tab${lagna === selected ? ' lagna-palette__tab--active' : ''}`}
          onClick={() => onSelect(lagna)}
        >
          {lagna}
        </button>
      ))}
    </div>
  );
}
