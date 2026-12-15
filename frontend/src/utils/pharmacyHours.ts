/**
 * Formats an HH:MM or HH:MM:SS time string into 12-hour AM/PM format (e.g. "08:00 AM", "11:00 PM").
 */
export function formatTime12h(timeStr?: string | null): string {
  if (!timeStr) return '—';
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return '—';
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return '—';
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Formats an ISO datetime string into 12-hour AM/PM format.
 */
export function formatDateTime12h(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Determines whether a pharmacy is currently open based on its HH:MM(:SS) opening and closing times.
 */
export function isPharmacyOpenNow(openingTime?: string, closingTime?: string): boolean {
  if (!openingTime || !closingTime) return false;
  const [oh, om] = openingTime.split(':').map((n) => parseInt(n, 10));
  const [ch, cm] = closingTime.split(':').map((n) => parseInt(n, 10));
  if ([oh, om, ch, cm].some((v) => Number.isNaN(v))) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = oh * 60 + om;
  const closeMinutes = ch * 60 + cm;

  if (closeMinutes >= openMinutes) {
    return currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
  }
  // Overnight hours (e.g. 09:00 to 02:00)
  return currentMinutes >= openMinutes || currentMinutes <= closeMinutes;
}
