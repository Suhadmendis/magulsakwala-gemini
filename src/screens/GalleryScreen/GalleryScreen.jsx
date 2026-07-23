import { useNavigate } from 'react-router-dom';
import { GALLERY_CATEGORIES } from '../../features/gallery/galleryCategories.js';

function GalleryItem({ path, label }) {
  return (
    <div className="gallery-item">
      <div className="gallery-item__thumb">
        <img
          src={`${path}/cover.jpg`}
          alt={label}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            e.currentTarget.nextElementSibling.style.display = 'flex';
          }}
        />
        <div className="gallery-item__placeholder">empty</div>
      </div>
      <div className="gallery-item__label">{label}</div>
      <div className="gallery-item__path">{path}</div>
    </div>
  );
}

export default function GalleryScreen() {
  const navigate = useNavigate();

  return (
    <div className="dashboard-shell">
      <div className="gallery-screen">
        <div className="gallery-screen__header">
          <button type="button" className="gallery-back" onClick={() => navigate('/')}>
            ← Back
          </button>
          <h1>Gallery</h1>
        </div>

        {GALLERY_CATEGORIES.map((category) => (
          <section key={category.id} className="gallery-category">
            <div className="gallery-category__header">
              <h2>{category.label}</h2>
              <span className="gallery-category__hint">{category.hint}</span>
            </div>
            {category.items.length > 0 ? (
              <div className="gallery-grid">
                {category.items.map((item) => (
                  <GalleryItem
                    key={item.slug}
                    label={item.label}
                    path={`/gallery/${category.id}/${item.slug}`}
                  />
                ))}
              </div>
            ) : (
              <div className="gallery-grid">
                <GalleryItem label={category.label} path={`/gallery/${category.id}`} />
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
