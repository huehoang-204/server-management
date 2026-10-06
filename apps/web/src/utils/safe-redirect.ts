/**
 * Chỉ chấp nhận đường dẫn nội bộ ("/dashboard"), chặn open redirect kiểu
 * "//evil.com", "https://evil.com", "/\\evil.com".
 */
export function toSafeInternalPath(candidate: string | null | undefined, fallback: string): string {
  if (!candidate || !candidate.startsWith('/')) return fallback;
  if (candidate.startsWith('//') || candidate.startsWith('/\\')) return fallback;
  return candidate;
}
