import { useState } from 'react';
import Clock from './components/Clock.jsx';
import Footer from './components/Footer.jsx';
import Timer from './components/Timer.jsx';
import Weather from './components/Weather.jsx';
import { findRegion, findSido } from './lib/regions.js';
import { loadSettings, saveSettings } from './lib/settings.js';

export default function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [sidoCode, setSidoCode] = useState(() => findRegion(settings.regionCode).sidoCode);
  // 시·도만 바꾸고 시·군·구를 아직 고르지 않았으면 빈 글자다.
  const [regionCode, setRegionCode] = useState(settings.regionCode);

  const updateSettings = (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const selectRegion = (code) => {
    setRegionCode(code);
    if (code) updateSettings({ regionCode: code });
  };

  const selectSido = (code) => {
    const { districts } = findSido(code);
    setSidoCode(code);
    selectRegion(districts.length === 1 ? districts[0].code : '');
  };

  return (
    <div className="app">
      <h1 className="visually-hidden">시계·타이머·날씨</h1>
      <main className="layout">
        <Clock
          hour12={settings.hour12}
          onToggle={() => updateSettings({ hour12: !settings.hour12 })}
        />
        <Timer />
        <Weather
          sidoCode={sidoCode}
          region={findRegion(regionCode)}
          hour12={settings.hour12}
          onSidoChange={selectSido}
          onRegionChange={selectRegion}
        />
      </main>
      <Footer />
    </div>
  );
}
