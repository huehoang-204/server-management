const SECTION_MARKER = /^@@SECTION:([a-z0-9-]+)@@$/;

/** Dòng lệnh shell in marker cho một section (dùng trong script hằng số của operation). */
export function sectionMarker(name: string): string {
  return `echo '@@SECTION:${name}@@'`;
}

/** Tách stdout có marker `@@SECTION:name@@` thành từng phần. Nội dung trước marker đầu bị bỏ. */
export function splitSections(stdout: string): Map<string, string> {
  const sections = new Map<string, string>();
  let currentName: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (currentName !== null) sections.set(currentName, buffer.join('\n').trim());
  };
  for (const line of stdout.split('\n')) {
    const match = SECTION_MARKER.exec(line.trim());
    if (match?.[1]) {
      flush();
      currentName = match[1];
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  flush();
  return sections;
}
