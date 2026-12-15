import { useEffect, useState } from 'react';
import Home from './Home.jsx';
import { useDemo } from '../features/useDemo.js';
import { Report, Incidents, Notices, Updates, About } from '../features/Pages.jsx';
import './App.css';
import '../features/Workspace.css';

const pages = [['home','Overview'],['report','Report outage'],['incidents','Incidents'],['reports','My reports'],['news','Grid news'],['updates','Updates'],['utility','Utility demo'],['others','About']];
const readPage = () => pages.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'home';

export default function App() {
  const [page, setPage] = useState(readPage);
  const [darkMode, setDarkMode] = useState(() => {
    try { return (localStorage.getItem('gridresq-theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark'; }
    catch { return false; }
  });
  const demo = useDemo();
  useEffect(() => {
    const change = () => { setPage(readPage()); window.scrollTo(0,0); };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => { document.title = pages.find(([id]) => id === page)[1] + ' | GridResQ'; }, [page]);
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    try { localStorage.setItem('gridresq-theme', darkMode ? 'dark' : 'light'); } catch { /* Session theme still works. */ }
  }, [darkMode]);
  return <>
    <header className="site-header"><div className="site-header-inner">
      <a className="wordmark" href="#home"><span className="brand-mark" aria-hidden="true"><i /></span><span>Grid<span className="wordmark-accent">ResQ</span></span></a>
      <span className="city-label">Coimbatore, Tamil Nadu</span>
      <button type="button" className="theme-switch" role="switch" aria-checked={darkMode} onClick={() => setDarkMode(!darkMode)}><span className="switch-track" aria-hidden="true" />Dark mode</button>
    </div><nav className="workspace-nav" aria-label="Main navigation">{pages.map(([id,label]) => <a key={id} href={'#'+id} aria-current={page===id?'page':undefined}>{label}</a>)}</nav></header>
    <div className="demo-banner">Citizen workflows use demo data · TNPDCL schedules show collection status</div>
    {demo.storageError && <p role="alert">{demo.storageError}</p>}
    <main className={page === 'home' ? 'page' : 'workspace'} key={page}>
      {page === 'home' && <Home incidents={demo.data.incidents.filter(i => i.status !== 'Resolved')} />}
      {page === 'report' && <Report demo={demo} />}
      {page === 'incidents' && <Incidents demo={demo} />}
      {page === 'reports' && <Incidents demo={demo} own />}
      {page === 'utility' && <Incidents demo={demo} utility />}
      {page === 'news' && <Notices demo={demo} />}
      {page === 'updates' && <Updates demo={demo} />}
      {page === 'others' && <About demo={demo} />}
    </main>
    <footer className="site-footer"><a href="#home">GridResQ</a><span>Connected communities. Clearer updates.</span><a href="#others">About this demo</a></footer>
  </>;
}
