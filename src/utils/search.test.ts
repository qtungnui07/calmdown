import { describe, expect, it } from 'vitest';
import { matchesSearch, normalizeVietnamese } from './search';

describe('Vietnamese search', () => {
  it('matches both accent marks and the distinct đ letter', () => {
    expect(normalizeVietnamese('Chuyến đi Đà Lạt')).toBe('chuyen di da lat');
    expect(matchesSearch('Dậy sớm ngắm sương', 'ngam suong')).toBe(true);
    expect(matchesSearch('Chuyến đi Đà Lạt', 'da lat')).toBe(true);
  });

  it('does not match unrelated text', () => {
    expect(matchesSearch('Hoàn thành báo cáo', 'sinh nhật')).toBe(false);
  });
});
