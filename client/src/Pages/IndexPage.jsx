import {useEffect, useMemo, useState} from 'react';
import axios from 'axios';
import {Link} from 'react-router-dom';
import Image from '../Components/Image.jsx';
import './Marketplace.css';

export default function IndexPage() {
  const [places, setPlaces] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    axios.get('/places')
      .then(({data}) => {
        if (active) setPlaces(Array.isArray(data) ? data : []);
      })
      .catch((requestError) => {
        if (!active) return;
        console.error('Failed to load marketplace listings:', requestError.message);
        setError('We could not load marketplace listings. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredPlaces = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return places;

    return places.filter((place) =>
      [place.title, place.address, place.description]
        .some((value) => typeof value === 'string' && value.toLowerCase().includes(query)),
    );
  }, [places, search]);

  return (
    <main className="marketplace-page">
      <header className="marketplace-heading">
        <div>
          <p className="marketplace-eyebrow">Agrosell marketplace</p>
          <h1>Fresh produce, closer to you.</h1>
          <p className="marketplace-intro">
            Explore produce shared by farmers and connect directly with sellers.
          </p>
        </div>
        <Link className="marketplace-action" to="/chooser">Join Agrosell</Link>
      </header>

      <label className="marketplace-search">
        <span className="visually-hidden">Search produce or location</span>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" />
        </svg>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search produce or location"
        />
      </label>

      {loading && <p className="marketplace-message" role="status">Loading marketplace…</p>}
      {!loading && error && <p className="marketplace-message marketplace-message--error" role="alert">{error}</p>}
      {!loading && !error && filteredPlaces.length === 0 && (
        <section className="marketplace-empty">
          <span className="marketplace-empty-icon" aria-hidden="true">🌱</span>
          <h2>{places.length ? 'No matching produce yet' : 'The marketplace is getting ready'}</h2>
          <p>
            {places.length
              ? 'Try another search to find available produce.'
              : 'There are no listings yet. Check back soon, or join Agrosell to share your produce.'}
          </p>
          {search && places.length > 0 ? (
            <button type="button" className="marketplace-action marketplace-clear" onClick={() => setSearch('')}>
              Clear search
            </button>
          ) : (
            <Link className="marketplace-action" to="/chooser">Get started</Link>
          )}
        </section>
      )}

      {!loading && !error && filteredPlaces.length > 0 && (
        <section className="marketplace-grid" aria-label="Available produce">
          {filteredPlaces.map((place) => (
            <Link className="marketplace-card" to={`/place/${place._id}`} key={place._id}>
              {place.photos?.[0] ? (
                <Image className="marketplace-card-image" src={place.photos[0]} alt={place.title || 'Produce'} />
              ) : (
                <div className="marketplace-card-placeholder" aria-hidden="true">🌾</div>
              )}
              <div className="marketplace-card-content">
                <div className="marketplace-card-title">
                  <h2>{place.title || 'Fresh produce'}</h2>
                  {place.price != null && <span>₹{place.price}<small> / kg</small></span>}
                </div>
                {place.address && <p className="marketplace-card-location">{place.address}</p>}
                {place.description && <p className="marketplace-card-description">{place.description}</p>}
              </div>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
