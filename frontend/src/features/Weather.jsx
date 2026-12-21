import { useEffect, useState } from 'react';

export default function Weather() {
  const [weather, setWeather] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch('/api/weather', { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) { setWeather(data); setFailed(false); }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void refresh();
    const timer = setInterval(refresh, 300000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);
  return <section className="area-status" aria-label="Coimbatore weather">
    <div><h2>Coimbatore weather</h2>
      {weather && <>
        <p>{weather.temperature} °C · Gusts {weather.gust} km/h · Precipitation {weather.precipitation} mm</p>
        <small>Model estimate for {new Date(weather.time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST · <a href="https://open-meteo.com/">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
      </>}
      {failed ? <p>Weather update unavailable.</p> : !weather && <p>Loading weather…</p>}
    </div>
  </section>;
}
