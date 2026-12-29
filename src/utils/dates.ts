export const toDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const fromDateKey = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const addDays = (date: Date, amount: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
};

export const todayKey = (): string => toDateKey(new Date());

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const longDate = (date = new Date()): string =>
  capitalize(new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(date));

export const shortDate = (key: string): string =>
  new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long' }).format(fromDateKey(key));

export const dueLabel = (key: string, time: string): string => {
  const difference = Math.round((fromDateKey(key).getTime() - fromDateKey(todayKey()).getTime()) / 86400000);
  const suffix = time ? ` · ${time}` : '';
  if (difference === 0) return `Hôm nay${suffix}`;
  if (difference === 1) return `Ngày mai${suffix}`;
  if (difference === -1) return `Hôm qua${suffix}`;
  return `${shortDate(key)}${suffix}`;
};

export const isOverdue = (date: string, time: string, completed: boolean): boolean => {
  if (completed) return false;
  const now = new Date();
  if (date < todayKey()) return true;
  return date === todayKey() && Boolean(time) && time < `${now.getHours()}`.padStart(2, '0') + ':' + `${now.getMinutes()}`.padStart(2, '0');
};

export const greeting = (date = new Date()): string => {
  const hour = date.getHours();
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 13) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};

export const buildMonthGrid = (month: Date): Date[] => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = addDays(first, -mondayOffset);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
};

export const formatMonth = (month: Date): string =>
  capitalize(new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(month));

export const dateTimeValue = (date: string, time: string): number => {
  const base = fromDateKey(date).getTime();
  if (!time) return base + 23 * 60 * 60 * 1000 + 59 * 60 * 1000;
  const [hours, minutes] = time.split(':').map(Number);
  return base + hours * 3600000 + minutes * 60000;
};
