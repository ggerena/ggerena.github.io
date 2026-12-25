function escapeIcsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function parseBlockTime(timeStr) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr || '').trim());
  if (!match) return { h: 9, m: 0 };
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59 ? { h, m } : { h: 9, m: 0 };
}

function formatIcsLocalDate(dateObj, h, m) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${dateObj.getFullYear()}${pad(dateObj.getMonth() + 1)}${pad(dateObj.getDate())}T${pad(h)}${pad(m)}00`;
}

function buildBlockVevent(block, idx, baseDate, stamp) {
  const id = String(block.id || `b${idx + 1}`).trim();
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '') || `b${idx + 1}`;
  const title = (block.title || `Bloque ${idx + 1}`).trim();
  const { h, m } = parseBlockTime(block.time);
  const endTotal = Math.min(23 * 60 + 59, h * 60 + m + 10);
  const link = `https://ggerena.cl/kawaii-meds/?bloque=${encodeURIComponent(id)}`;
  const summary = escapeIcsText(`🐱 MichiMeds · ${title}`);
  const desc = escapeIcsText(`Abrir bloque en MichiMeds: ${link}`);
  return [
    'BEGIN:VEVENT',
    `UID:michimeds-${safeId}@ggerena.cl`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${formatIcsLocalDate(baseDate, h, m)}`,
    `DTEND:${formatIcsLocalDate(baseDate, Math.floor(endTotal / 60), endTotal % 60)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    `URL:${link}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT'
  ];
}

function buildIcsCalendar(blocks) {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MichiMeds//Recordatorios//ES',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:MichiMeds'
  ];
  blocks.forEach((b, idx) => lines.push(...buildBlockVevent(b, idx, now, stamp)));
  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

function downloadIcsReminders(blocks, statusEl) {
  if (!Array.isArray(blocks) || !blocks.length) {
    if (statusEl) statusEl.textContent = 'Primero configura o importa tus bloques.';
    return;
  }
  const ics = buildIcsCalendar(blocks);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'michimeds-recordatorios.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (statusEl) statusEl.textContent = '✓ Descargado michimeds-recordatorios.ics (solo horas y títulos).';
}

window.MochiIcs = { buildIcsCalendar, downloadIcsReminders };
