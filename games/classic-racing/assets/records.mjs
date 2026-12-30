const RECORD_KEY = 'classicRacingBestV2';

export function loadRecord() {
  try {
    return Math.max(0, parseInt(localStorage.getItem(RECORD_KEY) || '0', 10) || 0);
  } catch (_) {
    return 0;
  }
}

export function saveRecord(best) {
  try {
    if (best > loadRecord()) localStorage.setItem(RECORD_KEY, String(best));
  } catch (_) {}
}
