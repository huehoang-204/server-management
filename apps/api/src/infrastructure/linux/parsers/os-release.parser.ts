export interface OsRelease {
  name: string | null;
  versionId: string | null;
  prettyName: string | null;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  const quoted = /^(['"])(.*)\1$/.exec(trimmed);
  return quoted?.[2] ?? trimmed;
}

/** Đọc /etc/os-release (định dạng KEY=value, value có thể nằm trong nháy). */
export function parseOsRelease(content: string): OsRelease {
  const values = new Map<string, string>();
  for (const line of content.split('\n')) {
    const separator = line.indexOf('=');
    if (separator <= 0 || line.trimStart().startsWith('#')) continue;
    values.set(line.slice(0, separator).trim(), unquote(line.slice(separator + 1)));
  }
  return {
    name: values.get('NAME') ?? null,
    versionId: values.get('VERSION_ID') ?? null,
    prettyName: values.get('PRETTY_NAME') ?? null,
  };
}
