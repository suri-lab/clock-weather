// WMO 날씨 코드(요구사항 5.3)
const GROUPS = [
  { codes: [0], label: '맑음', icon: 'sun', nightIcon: 'moon' },
  { codes: [1, 2], label: '구름 조금', icon: 'partly-sunny', nightIcon: 'partly-night' },
  { codes: [3], label: '흐림', icon: 'cloud' },
  { codes: [45, 48], label: '안개', icon: 'fog' },
  { codes: [51, 53, 55], label: '이슬비', icon: 'drizzle' },
  { codes: [56, 57, 66, 67], label: '어는 비', icon: 'freezing-rain' },
  { codes: [61, 63, 65], label: '비', icon: 'rain' },
  { codes: [71, 73, 75, 77], label: '눈', icon: 'snow' },
  { codes: [80, 81, 82], label: '소나기', icon: 'shower' },
  { codes: [85, 86], label: '소낙눈', icon: 'snow' },
  { codes: [95, 96, 97, 99], label: '뇌우', icon: 'thunder' },
];

export function describeWeather(code, isDay = true) {
  const group = GROUPS.find(({ codes }) => codes.includes(code));
  if (!group) return { label: '정보 없음', icon: 'unknown' };
  return { label: group.label, icon: (!isDay && group.nightIcon) || group.icon };
}
