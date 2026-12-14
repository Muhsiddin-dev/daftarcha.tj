const MONTHS = [
  "январ", "феврал", "март", "апрел", "май", "июн",
  "июл", "август", "сентябр", "октябр", "ноябр", "декабр",
];

const nf = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });

export function formatMoney(value: number) {
  return `${nf.format(value)} сом.`;
}

/**
 * Бекенд вақтро бо UTC медиҳад; дар баъзе схемаҳо бе "Z" (масалан created_at-и қарздор).
 * Бе "Z" JavaScript онро ҳамчун вақти маҳаллӣ мехонад — ин ҷо онро ислоҳ мекунем.
 */
export function parseServerDate(iso: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date(`${iso}T00:00:00`); // танҳо сана
  return new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`);
}

export function formatDate(iso: string | null) {
  if (!iso) return "—";
  const d = parseServerDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  const d = parseServerDate(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${formatDate(iso)}, ${hh}:${mm}`;
}

export function relativeTime(iso: string | null) {
  if (!iso) return "Ҳеҷ гоҳ";
  const minutes = Math.floor((Date.now() - parseServerDate(iso).getTime()) / 60_000);
  if (minutes < 1) return "Ҳозир";
  if (minutes < 60) return `${minutes} дақиқа пеш`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} соат пеш`;
  return `${Math.floor(hours / 24)} рӯз пеш`;
}

export function todayLabel() {
  const d = new Date();
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function weekdayShort(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat("tg-TJ", { weekday: "short" }).format(date);
}