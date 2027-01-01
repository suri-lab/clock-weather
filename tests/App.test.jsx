import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { regions } from '../src/lib/regions.js';

const button = (name) => screen.getByRole('button', { name });
const sido = () => screen.getByLabelText('시·도');
const district = () => screen.getByLabelText('시·군·구');
const choose = (select, name) =>
  fireEvent.change(select, {
    target: { value: within(select).getByRole('option', { name }).value },
  });
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2027-01-01T23:59:58+09:00') });
});

describe('시계', () => {
  it('1초마다 바뀌고 자정에 날짜가 바뀐다', () => {
    render(<App />);
    expect(screen.getByText('23:59:58')).toBeVisible();
    wait(1000);
    expect(screen.getByText('23:59:59')).toBeVisible();
    wait(1000);
    expect(screen.getByText('00:00:00')).toBeVisible();
    expect(screen.getByText('2027년 1월 2일 토요일')).toBeVisible();
  });

  it('12시간제로 바꾼 설정이 다시 열어도 유지된다', () => {
    const { unmount } = render(<App />);
    fireEvent.click(button('12시간제로 보기'));
    expect(screen.getByText('11:59:58')).toBeVisible();
    unmount();
    render(<App />);
    expect(screen.getByText('오후')).toBeVisible();
    expect(button('24시간제로 보기')).toBeVisible();
  });
});

describe('타이머', () => {
  const setTime = (h, m, s) => {
    fireEvent.change(screen.getByLabelText('시'), { target: { value: h } });
    fireEvent.change(screen.getByLabelText('분'), { target: { value: m } });
    fireEvent.change(screen.getByLabelText('초'), { target: { value: s } });
  };

  it.each([
    ['0', '0', '0', '1초 이상'],
    ['', '', '', '1초 이상'],
    ['24', '0', '0', '0~23'],
    ['0', '60', '0', '0~59'],
    ['0', '-1', '0', '0~59'],
    ['0', '1.', '0', '0~59'],
  ])('잘못된 값 %s:%s:%s 은 시작하지 않고 안내한다', (h, m, s, message) => {
    render(<App />);
    setTime(h, m, s);
    fireEvent.click(button('시작'));
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(button('시작')).toBeVisible();
  });

  it('상태에 맞는 버튼을 보여 주고, 완료를 알리고, 설정한 시간으로 돌아간다', () => {
    render(<App />);
    setTime('0', '0', '10');
    fireEvent.click(button('시작'));
    expect(screen.getByLabelText('초')).toBeDisabled();
    wait(4000);
    fireEvent.click(button('일시정지'));
    wait(30000);
    expect(screen.getByRole('timer')).toHaveTextContent('00:00:06');
    expect(button('초기화')).toBeVisible();
    fireEvent.click(button('재개'));
    wait(6000);
    expect(screen.getByRole('alert')).toHaveTextContent('타이머가 완료되었습니다');
    fireEvent.click(button('초기화'));
    expect(screen.getByRole('timer')).toHaveTextContent('00:00:10');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByLabelText('초')).toBeEnabled();
  });
});

describe('지역 선택', () => {
  it('첫 접속에는 전주시 덕진구를 보여 준다', () => {
    render(<App />);
    expect(screen.getByText('전북특별자치도 전주시 덕진구')).toBeVisible();
  });

  it('모든 시·도에서 해당 시·군·구만 목록에 나온다', () => {
    render(<App />);
    expect(sido().options).toHaveLength(regions.length);
    for (const item of regions) {
      fireEvent.change(sido(), { target: { value: item.code } });
      const values = [...district().options].map((option) => option.value).filter(Boolean);
      expect(values).toEqual(item.districts.map((d) => d.code));
    }
  });

  it('시·도만 바꾸면 선택을 안내하고, 저장된 지역은 그대로 둔다', () => {
    const { unmount } = render(<App />);
    choose(sido(), '부산광역시');
    expect(screen.getByText('시·군·구를 선택해 주세요.')).toBeVisible();
    unmount();
    render(<App />);
    expect(screen.getByText('전북특별자치도 전주시 덕진구')).toBeVisible();
  });

  it('고른 지역이 다시 열어도 유지된다', () => {
    const { unmount } = render(<App />);
    choose(sido(), '부산광역시');
    choose(district(), '중구');
    unmount();
    render(<App />);
    expect(screen.getByText('부산광역시 중구')).toBeVisible();
  });

  it('세종은 자동으로 선택된다', () => {
    render(<App />);
    choose(sido(), '세종특별자치시');
    expect(district()).toHaveDisplayValue('세종특별자치시');
    expect(screen.queryByText('시·군·구를 선택해 주세요.')).toBeNull();
  });
});

describe('날씨', () => {
  const settle = () => act(() => vi.advanceTimersByTimeAsync(0));
  const weatherReply = async () =>
    new Response(
      JSON.stringify({
        current: {
          time: '2027-01-01T23:45',
          temperature_2m: -3.3,
          relative_humidity_2m: 54,
          weather_code: 0,
          is_day: 0,
        },
      }),
    );

  it('기온, 습도, 상태, 아이콘, 시각, 출처를 표시한다', async () => {
    fetch.mockImplementation(weatherReply);
    const { container } = render(<App />);
    expect(screen.getByText('날씨를 불러오는 중입니다')).toBeVisible();
    await settle();
    expect(screen.getByText('-3.3℃')).toBeVisible();
    expect(screen.getByText('54%')).toBeVisible();
    expect(screen.getByText('맑음')).toBeVisible();
    expect(container.querySelector('[data-icon="moon"]')).not.toBeNull();
    expect(screen.getByText('갱신 1월 1일 23:59')).toBeVisible();
    expect(screen.getByText('자료 기준 1월 1일 23:45')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toHaveAttribute(
      'href',
      'https://open-meteo.com/',
    );
    expect(screen.getByText(/지역 좌표: 기상청/)).toBeVisible();
  });

  it('실패하면 이전 날씨임을 알리고, 그동안 시계와 타이머는 계속 동작한다', async () => {
    fetch.mockImplementation(weatherReply);
    render(<App />);
    await settle();
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    fireEvent.click(button('시작'));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    act(() => window.dispatchEvent(new Event('offline')));
    expect(screen.getByRole('alert')).toHaveTextContent('인터넷 연결이 끊겨');
    expect(screen.getByText('이전 날씨')).toBeVisible();
    expect(screen.getByText('전북특별자치도 전주시 덕진구')).toBeVisible();
    expect(screen.getByText('갱신 1월 1일 23:59')).toBeVisible();
    wait(1000);
    expect(screen.getByRole('timer')).toHaveTextContent('00:04:57');
    expect(screen.getByText('00:00:01')).toBeVisible();
  });

  it('모든 지역을 고를 때 그 지역의 좌표로 조회한다', () => {
    render(<App />);
    for (const item of regions) {
      fireEvent.change(sido(), { target: { value: item.code } });
      for (const { code, lat, lon } of item.districts) {
        // 이미 선택된 곳(세종)은 시·도를 고를 때 조회되었다.
        if (district().value !== code) fireEvent.change(district(), { target: { value: code } });
        const { searchParams } = new URL(fetch.mock.lastCall[0]);
        expect([searchParams.get('latitude'), searchParams.get('longitude')]).toEqual([
          String(lat),
          String(lon),
        ]);
      }
    }
    // 첫 접속의 기본 지역 1회 + 전국 시·군·구
    expect(fetch).toHaveBeenCalledTimes(1 + regions.flatMap((s) => s.districts).length);
  });
});
