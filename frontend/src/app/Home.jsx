import { useState } from 'react';
import OutageMap from '../map/OutageMap.jsx';
import Cityscape from './Cityscape.jsx';
import ScheduledOutages from '../features/ScheduledOutages.jsx';
import Weather from '../features/Weather.jsx';
import './Home.css';

export default function Home({ incidents }) {
  const [area, setArea] = useState('');

  function selectArea(event) {
    event.preventDefault();
    setArea(new FormData(event.currentTarget).get('pincode'));
  }

  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <Cityscape />
        <div className="hero-content">
          <div className="hero-copy">
            <h1 id="home-title">Power updates<br /><span>for your area.</span></h1>
            <p>Explore the outage map and local grid notices.</p>
          </div>
          <form className="area-field" onSubmit={selectArea}>
            <input aria-label="Your area" name="pincode" type="text" inputMode="numeric"
              autoComplete="postal-code" placeholder="Enter PIN code" pattern="[1-9][0-9]{5}" maxLength={6} required />
            <button type="submit">Set area</button>
          </form>
          {area && <p className="area-result" role="status">Selected area: {area}. Live status unavailable.</p>}
        </div>
      </section>

      <aside className="notice">
        <div className="notice-inner">
          <strong>Grid news</strong>
          <p>Sample notice · Saturday morning maintenance in Riverside</p>
          <a href="#news">View news <span aria-hidden="true">→</span></a>
        </div>
      </aside>

      <OutageMap outages={incidents} />
      <ScheduledOutages compact />
      <Weather />

      <section className="area-status" aria-labelledby="status-title">
        <div>
          <h2 id="status-title">Is it just me?</h2>
          <p>{area ? `Live outage status is unavailable for ${area}.` : 'Live outage status is currently unavailable.'}</p>
        </div>
        <div className="report-action">
          <a className="primary-action" href="#report">Report a power cut →</a>
          <small>Try the citizen reporting workflow.</small>
        </div>
      </section>
    </>
  );
}
