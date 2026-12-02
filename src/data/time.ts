/** Small date helpers. Everything is stored as ISO strings, shown in the user's local time. */

const DAY = 24 * 60 * 60 * 1000;

export function at(daysFromToday: number, hour = 9, minute = 0): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setTime(d.getTime() + daysFromToday * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function dayDiff(iso: string, from = new Date()) {
  return Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(from).getTime()) / DAY);
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WD_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const weekday = (iso: string) => WD[new Date(iso).getDay()];
export const weekdayLong = (iso: string) => WD_LONG[new Date(iso).getDay()];
export const monthShort = (iso: string) => MON[new Date(iso).getMonth()];
export const monthLong = (iso: string) => MON_LONG[new Date(iso).getMonth()];
export const dayNum = (iso: string) => new Date(iso).getDate();

/** "Today", "Tomorrow", "Thu", or "4 Dec" */
export function relDay(iso: string) {
  const n = dayDiff(iso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n > 1 && n < 7) return weekday(iso);
  return `${dayNum(iso)} ${monthShort(iso)}`;
}

export function clock(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
}

export function clockFull(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** "Thu 4 Dec, 9 am" */
export function dueLabel(iso: string) {
  return `${weekday(iso)} ${dayNum(iso)} ${monthShort(iso)}, ${clock(iso)}`;
}

export function shortDate(iso: string) {
  return `${dayNum(iso)} ${monthShort(iso)}`;
}

export function todayHeading() {
  const now = new Date().toISOString();
  return `${weekdayLong(now)} ${dayNum(now)} ${monthLong(now)}`.toUpperCase();
}

export function weeksSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (7 * DAY));
}

export function isThisMonth(iso: string) {
  const d = new Date(iso);
  const n = new Date();
  return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
}

export function addMinutes(iso: string, mins: number) {
  return new Date(new Date(iso).getTime() + mins * 60000).toISOString();
}
