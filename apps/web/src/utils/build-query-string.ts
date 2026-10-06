type QueryValue = string | number | boolean | null | undefined;

/** Bỏ giá trị rỗng/undefined, trả về "?a=1&b=2" hoặc "" nếu không có tham số. */
export function buildQueryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
