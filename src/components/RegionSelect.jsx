import { findSido, regions } from '../lib/regions.js';

export default function RegionSelect({ sidoCode, regionCode, onSidoChange, onRegionChange }) {
  return (
    <div className="region-select">
      <label className="field">
        <span>시·도</span>
        <select value={sidoCode} onChange={(event) => onSidoChange(event.target.value)}>
          {regions.map((sido) => (
            <option key={sido.code} value={sido.code}>
              {sido.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>시·군·구</span>
        <select value={regionCode} onChange={(event) => onRegionChange(event.target.value)}>
          <option value="" disabled>
            선택하세요
          </option>
          {findSido(sidoCode).districts.map((district) => (
            <option key={district.code} value={district.code}>
              {district.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
