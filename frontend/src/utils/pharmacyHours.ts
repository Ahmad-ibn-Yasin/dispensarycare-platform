/**
 * Determines whether a pharmacy is currently open based on its HH:MM(:SS) opening and closing times.
 */
export function isPharmacyOpenNow(openingTime?: string, closingTime?: string): boolean {
  if (!openingTime || !closingTime) return true;
  const [oh, om] = openingTime.split(':').map((n) => parseInt(n, 10));
  const [ch, cm] = closingTime.split(':').map((n) => parseInt(n, 10));
  if ([oh, om, ch, cm].some((v) => Number.isNaN(v))) return true;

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
