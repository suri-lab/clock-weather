import { useWeather } from '../hooks/useWeather.js';
import { formatDateTime } from '../lib/formatTime.js';
import { describeWeather } from '../lib/weatherCodes.js';
import RegionSelect from './RegionSelect.jsx';
import WeatherIcon from './WeatherIcon.jsx';

const ERROR_TEXT = {
  offline: '인터넷 연결이 끊겨 날씨를 갱신할 수 없습니다',
  failed: '날씨 정보를 불러오지 못했습니다',
};
const NO_DATA = '정보 없음';

/** region: { code, name, sidoCode, sidoName, lat, lon } 또는 null(시·군·구 미선택) */
export default function Weather({ sidoCode, region, hour12, onSidoChange, onRegionChange }) {
  const { weather, updatedAt, loading, error, retry } = useWeather(region);

  return (
    <section className="card weather" aria-labelledby="weather-title">
      <div className="weather-head">
        <h2 id="weather-title">날씨</h2>
        <p className="muted" role="status">
          {loading && '날씨를 불러오는 중입니다'}
        </p>
      </div>
      <RegionSelect
        sidoCode={sidoCode}
        regionCode={region?.code ?? ''}
        onSidoChange={onSidoChange}
        onRegionChange={onRegionChange}
      />
      {error && (
        <div className="weather-error">
          <p role="alert">
            {ERROR_TEXT[error]}
            {weather && '. 아래는 이전 날씨입니다.'}
          </p>
          {error === 'failed' && (
            <button type="button" className="button secondary" onClick={retry}>
              다시 시도
            </button>
          )}
        </div>
      )}
      <div className="weather-body">
        {region ? (
          <p className="weather-region">
            {region.sidoName === region.name ? region.name : `${region.sidoName} ${region.name}`}
            {error && weather && <span className="badge">이전 날씨</span>}
          </p>
        ) : (
          <p className="muted">시·군·구를 선택해 주세요.</p>
        )}
        {weather && <WeatherValues weather={weather} updatedAt={updatedAt} hour12={hour12} />}
      </div>
    </section>
  );
}

function WeatherValues({ weather, updatedAt, hour12 }) {
  const { label, icon } = describeWeather(weather.code, weather.isDay);
  const { temperature, humidity, observedAt } = weather;

  return (
    <>
      <div className="weather-now">
        <WeatherIcon name={icon} />
        <dl>
          <div>
            <dt>상태</dt>
            <dd>{label}</dd>
          </div>
          <div>
            <dt>기온</dt>
            <dd>{temperature === null ? NO_DATA : `${temperature.toFixed(1)}℃`}</dd>
          </div>
          <div>
            <dt>습도</dt>
            <dd>{humidity === null ? NO_DATA : `${Math.round(humidity)}%`}</dd>
          </div>
        </dl>
      </div>
      <p className="weather-meta">
        <span>갱신 {formatDateTime(updatedAt, hour12)}</span>
        <span>
          자료 기준 {observedAt === null ? NO_DATA : formatDateTime(observedAt, hour12)}
        </span>
      </p>
      <p className="weather-meta">
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Weather data by Open-Meteo.com
        </a>
      </p>
    </>
  );
}
