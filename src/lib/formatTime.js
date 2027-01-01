const TIME_ZONE = 'Asia/Seoul';

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'long',
});

const pad = (value) => String(value).padStart(2, '0');
const toParts = (format, ms) =>
  Object.fromEntries(format.formatToParts(ms).map(({ type, value }) => [type, value]));

export function getClockParts(ms, hour12) {
  const parts = toParts(timeFormat, ms);
  const hour = Number(parts.hour);
  const rest = `${pad(parts.minute)}:${pad(parts.second)}`;
  if (!hour12) return { period: '', time: `${pad(hour)}:${rest}` };
  return { period: hour < 12 ? '오전' : '오후', time: `${hour % 12 || 12}:${rest}` };
}

/** 예: 2027년 1월 1일 금요일 */
export function formatDate(ms) {
  const { year, month, day, weekday } = toParts(dateFormat, ms);
  return `${parseInt(year, 10)}년 ${parseInt(month, 10)}월 ${parseInt(day, 10)}일 ${weekday}`;
}

/** 초를 HH:MM:SS로 바꾼다. */
export function formatDuration(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(pad)
    .join(':');
}

/** 예: 1월 1일 13:05, 1월 1일 오후 1:05 */
export function formatDateTime(ms, hour12) {
  const { month, day } = toParts(dateFormat, ms);
  const { period, time } = getClockParts(ms, hour12);
  const clock = `${period} ${time.slice(0, -3)}`.trim();
  return `${parseInt(month, 10)}월 ${parseInt(day, 10)}일 ${clock}`;
}
