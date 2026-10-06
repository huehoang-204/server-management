const SENSITIVE_KEY_PATTERN =
  /pass(word)?|secret|token|private.?key|credential|authorization|cookie/i;
const REDACTED = '[REDACTED]';
const MAX_DEPTH = 5;
const MAX_STRING_LENGTH = 1000;
const MAX_ARRAY_ITEMS = 100;

export type AuditMetadataValue =
  string | number | boolean | null | AuditMetadataValue[] | { [key: string]: AuditMetadataValue };

function sanitizeValue(value: unknown, depth: number): AuditMetadataValue {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.slice(0, MAX_STRING_LENGTH);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (depth >= MAX_DEPTH) return '[TRUNCATED]';
  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY_ITEMS).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    return sanitizeObject(value as Record<string, unknown>, depth + 1);
  }
  return null;
}

function sanitizeObject(
  source: Record<string, unknown>,
  depth: number,
): Record<string, AuditMetadataValue> {
  const result: Record<string, AuditMetadataValue> = {};
  for (const [key, value] of Object.entries(source)) {
    result[key] = SENSITIVE_KEY_PATTERN.test(key) ? REDACTED : sanitizeValue(value, depth);
  }
  return result;
}

/** Chặn password/token/secret lọt vào AuditLog.metadata, giới hạn kích thước. */
export function sanitizeAuditMetadata(
  metadata: Record<string, unknown>,
): Record<string, AuditMetadataValue> {
  return sanitizeObject(metadata, 0);
}
