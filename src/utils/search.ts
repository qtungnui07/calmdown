export const normalizeVietnamese = (text: string): string => text
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd')
  .replace(/Đ/g, 'D')
  .toLowerCase()
  .trim();

export const matchesSearch = (text: string, query: string): boolean =>
  normalizeVietnamese(text).includes(normalizeVietnamese(query));
