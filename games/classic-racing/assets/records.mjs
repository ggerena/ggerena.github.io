export const RECORD_KEYS = { classic: 'classicRacingBestV2', 'era-run': 'classicRacingBestEraRunV2' };

export function loadRecord(mode) {
  try {
    return Math.max(0, parseInt(localStorage.getItem(RECORD_KEYS[mode]) || '0', 10) || 0);
  } catch (_) {
    return 0;
  }
}

export function saveRecord(mode, best) {
  try {
    if (best > loadRecord(mode)) localStorage.setItem(RECORD_KEYS[mode], String(best));
  } catch (_) {}
}
