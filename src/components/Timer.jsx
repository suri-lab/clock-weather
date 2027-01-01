import { useEffect, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer.js';
import { playBeep, prepareBeep } from '../lib/beep.js';
import { formatDuration } from '../lib/formatTime.js';

const FIELDS = [
  { key: 'hours', label: '시', max: 23, seconds: 3600 },
  { key: 'minutes', label: '분', max: 59, seconds: 60 },
  { key: 'seconds', label: '초', max: 59, seconds: 1 },
];
const PRIMARY_LABEL = { idle: '시작', running: '일시정지', paused: '재개', done: '초기화' };

const isValid = (text, max) => /^\d{0,2}$/.test(text.trim()) && Number(text) <= max;

export default function Timer() {
  const [input, setInput] = useState({ hours: '0', minutes: '5', seconds: '0' });
  const [error, setError] = useState('');
  const { status, remainingSeconds, start, pause, resume, reset } = useTimer({ onDone: playBeep });
  const primaryRef = useRef(null);

  const invalid = FIELDS.filter((field) => !isValid(input[field.key], field.max));
  const total =
    invalid.length > 0
      ? 0
      : FIELDS.reduce((sum, field) => sum + Number(input[field.key]) * field.seconds, 0);

  useEffect(() => {
    document.title =
      status === 'done' ? '타이머 완료 - 시계·타이머·날씨' : '시계·타이머·날씨';
  }, [status]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (status === 'running') return pause();
    if (status === 'done') return reset();
    if (status === 'paused') {
      prepareBeep();
      return resume();
    }
    if (invalid.length > 0) {
      return setError('시는 0~23, 분과 초는 0~59 사이의 숫자로 입력해 주세요.');
    }
    if (total === 0) return setError('1초 이상으로 설정해 주세요.');
    setError('');
    // 알림음은 사용자가 버튼을 누른 순간에만 준비할 수 있다.
    prepareBeep();
    return start(total);
  };

  const handleReset = () => {
    reset();
    // 초기화 버튼이 사라지므로 키보드 초점을 남는 버튼으로 옮긴다.
    primaryRef.current?.focus();
  };

  return (
    <section className="card timer" aria-labelledby="timer-title">
      <h2 id="timer-title">타이머</h2>
      <form onSubmit={handleSubmit} noValidate>
        <p className="timer-time" role="timer" aria-label="남은 시간">
          {formatDuration(status === 'idle' ? total : remainingSeconds)}
        </p>
        <div className="timer-inputs">
          {FIELDS.map(({ key, label, max }) => (
            <label key={key} className="field">
              <span>{label}</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                value={input[key]}
                disabled={status !== 'idle'}
                aria-invalid={error !== '' && (total === 0 || !isValid(input[key], max))}
                aria-describedby={error ? 'timer-error' : undefined}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  setInput({ ...input, [key]: event.target.value });
                  setError('');
                }}
              />
            </label>
          ))}
        </div>
        {error && (
          <p id="timer-error" className="message error" role="alert">
            {error}
          </p>
        )}
        {status === 'done' && (
          <p className="message done" role="alert">
            타이머가 완료되었습니다
          </p>
        )}
        <div className="timer-buttons">
          <button ref={primaryRef} type="submit" className="button">
            {PRIMARY_LABEL[status]}
          </button>
          {(status === 'running' || status === 'paused') && (
            <button type="button" className="button secondary" onClick={handleReset}>
              초기화
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
