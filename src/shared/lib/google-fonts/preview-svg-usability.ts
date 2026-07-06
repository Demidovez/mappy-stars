export function isUsablePreviewSvgMarkup(svg: string): boolean {
  const pathMatch = svg.match(/d="([^"]*)"/);

  if (!pathMatch) {
    return false;
  }

  const pathData = pathMatch[1] ?? "";

  if (!pathData.trim()) {
    return false;
  }

  if (pathData.length > 20_000) {
    return false;
  }

  const viewBoxMatch = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);

  if (viewBoxMatch && Number(viewBoxMatch[1]) <= 8 && Number(viewBoxMatch[2]) <= 8) {
    return false;
  }

  const tofuBoxes = pathData.match(/M(\d+) 16L\1 16/g) ?? [];

  if (tofuBoxes.length >= 3) {
    return false;
  }

  return true;
}
