export function looksLikeSvg(buffer: Buffer | Uint8Array): boolean {
  if (buffer.length === 0) {
    return false;
  }

  let offset = 0;

  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    offset = 3;
  }

  const head = Buffer.from(buffer.subarray(offset, Math.min(buffer.length, offset + 512)))
    .toString("utf8")
    .trimStart()
    .toLowerCase();

  return head.startsWith("<svg") || head.startsWith("<?xml") || head.startsWith("<!doctype svg");
}

export async function looksLikeSvgFromBlob(blob: Blob): Promise<boolean> {
  const buffer = await blob.arrayBuffer();

  return looksLikeSvg(new Uint8Array(buffer));
}

export function looksLikeSvgFromText(text: string): boolean {
  return looksLikeSvg(Buffer.from(text, "utf8"));
}
