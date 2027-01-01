import { useNow } from '../hooks/useNow.js';
import { formatDate, getClockParts } from '../lib/formatTime.js';

export default function Clock({ hour12, onToggle }) {
  const now = useNow();
  const { period, time } = getClockParts(now, hour12);

  return (
    <section className="card clock" aria-labelledby="clock-title">
      <h2 id="clock-title" className="visually-hidden">
        현재 시간
      </h2>
      <p className="clock-date">{formatDate(now)}</p>
      <p className="clock-time">
        {period && <span className="clock-period">{period} </span>}
        <span>{time}</span>
      </p>
      <button type="button" className="button secondary" onClick={onToggle}>
        {hour12 ? '24시간제로 보기' : '12시간제로 보기'}
      </button>
    </section>
  );
}
