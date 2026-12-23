import { useEffect, useState } from 'react';
import { latestWeek, playerByKey } from './lib/data.js';
import WeekPage from './components/WeekPage.jsx';
import PlayersPage from './components/PlayersPage.jsx';
import PlayerPage from './components/PlayerPage.jsx';
import DataPage from './components/DataPage.jsx';
import fusionLogo from './assets/fusionlogo-header.png';

function parseHash() {
  const [page, arg] = location.hash.replace(/^#\/?/, '').split('/');
  return { page: page || 'week', arg: arg ? decodeURIComponent(arg) : null };
}

function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export default function App() {
  const { page, arg } = useRoute();
  const player = page === 'player' ? playerByKey.get(arg) : null;

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/week">
          <img className="brand-mark" src={fusionLogo} alt="Metroid Fusion" width="106" height="56" /> Async Leaderboard
        </a>
        <nav>
          <a href={`#/week/${latestWeek.week}`} className={page === 'week' ? 'active' : ''}>
            Weekly
          </a>
          <a href="#/players" className={page === 'players' || page === 'player' ? 'active' : ''}>
            Players
          </a>
          <a href="#/data" className={page === 'data' ? 'active' : ''}>
            Data
          </a>
        </nav>
      </header>
      <main>
        {page === 'players' && <PlayersPage view={arg} />}
        {page === 'data' && <DataPage />}
        {page === 'player' && (player ? <PlayerPage player={player} /> : <p className="empty">Player not found.</p>)}
        {!['players', 'player', 'data'].includes(page) && (
          <WeekPage weekNumber={Number(arg) || latestWeek.week} />
        )}
      </main>
    </>
  );
}
