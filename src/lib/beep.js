let context;

/** 버튼을 누른 순간에 불러 브라우저의 소리 차단을 푼다. */
export function prepareBeep() {
  try {
    context ??= new AudioContext();
    context.resume().catch(() => {});
  } catch {
    // 소리를 낼 수 없어도 화면 안내는 그대로 나온다.
  }
}

export function playBeep() {
  if (!context) return;
  try {
    const start = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.8);
    gain.connect(context.destination);

    const tone = context.createOscillator();
    tone.frequency.value = 880;
    tone.connect(gain);
    tone.start(start);
    tone.stop(start + 0.8);
  } catch {
    // 위와 같다.
  }
}
