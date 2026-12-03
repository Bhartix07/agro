import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { UserContext } from '../UserContext.jsx';
import FarmingAssistant from '../Components/FarmingAssistant.jsx';
import wheat from '../assets/w.png';
import './AgrosellHome.css';

const benefits = [
  {
    number: '01',
    title: 'A fairer deal for farmers',
    description: 'Bring your harvest directly to buyers and keep the conversation clear from the start.',
  },
  {
    number: '02',
    title: 'Markets made more transparent',
    description: 'Discover produce and compare prices with fewer steps between the field and the market.',
  },
  {
    number: '03',
    title: 'A place for every partner',
    description: 'Farmers, vendors and delivery partners can all find their place in one connected network.',
  },
];

const steps = [
  ['01', 'Create your account', 'Choose the role that fits you and set up your Agrosell profile.'],
  ['02', 'Connect and trade', 'Find the people, produce and opportunities you need.'],
  ['03', 'Grow together', 'Build lasting connections across your local food community.'],
];

export default function AgrosellHome() {
  const { user } = useContext(UserContext);

  return (
    <main className="agrosell-home">
      <header className="agrosell-header">
        <Link className="agrosell-brand" to="/" aria-label="Agrosell home">
          <span className="agrosell-brand-mark">
            <img src={wheat} alt="" />
          </span>
          <span>Agrosell</span>
        </Link>

        <nav className="agrosell-nav" aria-label="Main navigation">
          <Link to="/vendor">Marketplace</Link>
          <a href="#how-it-works">How it works</a>
          <a href="#why-agrosell">Why Agrosell</a>
        </nav>

        <div className="agrosell-header-actions">
          <Link className="agrosell-signin" to={user ? '/account' : '/login'}>
            {user ? 'My account' : 'Log in'}
          </Link>
          <Link className="agrosell-button agrosell-button--small" to="/chooser">
            Get started
          </Link>
        </div>
      </header>

      <section className="agrosell-hero" id="marketplace">
        <div className="agrosell-hero-copy">
          <div className="agrosell-eyebrow">
            <span className="agrosell-eyebrow-dot" />
            A better way to grow together
          </div>
          <h1>
            Good food starts with <span>fair markets.</span>
          </h1>
          <p>
            Agrosell brings farmers, vendors and delivery partners together to make
            every harvest easier to discover, trade and deliver.
          </p>
          <div className="agrosell-hero-actions">
            <Link className="agrosell-button" to="/vendor">
              Explore marketplace <span aria-hidden="true">→</span>
            </Link>
            <Link className="agrosell-text-link" to="/chooser">
              Join Agrosell <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="agrosell-proof">
            <span className="agrosell-proof-icon" aria-hidden="true">✓</span>
            Built for the people behind every harvest
          </div>
        </div>

        <div className="agrosell-hero-art" aria-label="Illustration of a growing harvest">
          <div className="agrosell-art-sun" />
          <div className="agrosell-art-field agrosell-art-field--back" />
          <div className="agrosell-art-field agrosell-art-field--front" />
          <div className="agrosell-art-stem agrosell-art-stem--one">
            <i /><i /><i /><i />
          </div>
          <div className="agrosell-art-stem agrosell-art-stem--two">
            <i /><i /><i />
          </div>
          <div className="agrosell-harvest-card">
            <div className="agrosell-harvest-card-top">
              <span className="agrosell-harvest-icon" aria-hidden="true">✦</span>
              <span className="agrosell-live"><i /> Growing together</span>
            </div>
            <span className="agrosell-card-label">From field to community</span>
            <strong>Every harvest has a place here.</strong>
            <div className="agrosell-card-bottom">
              <span>Farmers</span><b>+</b><span>Buyers</span><b>+</b><span>Partners</span>
            </div>
          </div>
          <div className="agrosell-floating-note">
            <span className="agrosell-note-icon" aria-hidden="true">↗</span>
            <span><strong>Closer connections</strong><small>Better ways to trade</small></span>
          </div>
        </div>
      </section>

      <section className="agrosell-intro" id="why-agrosell">
        <div>
          <span className="agrosell-section-kicker">Rooted in connection</span>
          <h2>A stronger harvest starts with a stronger network.</h2>
        </div>
        <p>
          From growing and sourcing to getting produce where it needs to go,
          Agrosell helps bring the whole agricultural community closer.
        </p>
      </section>

      <section className="agrosell-benefits" aria-label="Agrosell benefits">
        {benefits.map((benefit) => (
          <article className="agrosell-benefit-card" key={benefit.number}>
            <span className="agrosell-benefit-number">{benefit.number}</span>
            <span className="agrosell-benefit-mark" aria-hidden="true">↗</span>
            <h3>{benefit.title}</h3>
            <p>{benefit.description}</p>
          </article>
        ))}
      </section>

      <section className="agrosell-how" id="how-it-works">
        <div className="agrosell-how-heading">
          <span className="agrosell-section-kicker">Simple by nature</span>
          <h2>Three steps. A world of possibility.</h2>
          <p>Start where you are. Find your people. Take the next step together.</p>
        </div>
        <div className="agrosell-steps">
          {steps.map(([number, title, description]) => (
            <article className="agrosell-step" key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <FarmingAssistant />

      <section className="agrosell-cta">
        <div className="agrosell-cta-decoration" aria-hidden="true">
          <img src={wheat} alt="" />
        </div>
        <div>
          <span className="agrosell-section-kicker">Your next season starts here</span>
          <h2>Let’s grow something good.</h2>
          <p>Join the Agrosell community and find your place in the journey.</p>
        </div>
        <Link className="agrosell-button agrosell-button--light" to="/chooser">
          Find your place <span aria-hidden="true">→</span>
        </Link>
      </section>

      <footer className="agrosell-footer">
        <Link className="agrosell-brand" to="/" aria-label="Agrosell home">
          <span className="agrosell-brand-mark">
            <img src={wheat} alt="" />
          </span>
          <span>Agrosell</span>
        </Link>
        <p>Connecting people. Growing possibilities.</p>
        <Link to="/helpline">Need a hand? Contact support</Link>
        <span className="agrosell-copyright">© {new Date().getFullYear()} Agrosell</span>
      </footer>
    </main>
  );
}
