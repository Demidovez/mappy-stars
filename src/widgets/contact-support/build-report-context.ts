export function buildErrorReportContext(parts: { digest?: string; errorMessage?: string; pageUrl?: string }): string {
  const lines = [
    parts.pageUrl ? `Page: ${parts.pageUrl}` : null,
    parts.errorMessage ? `Error: ${parts.errorMessage}` : null,
    parts.digest ? `Digest: ${parts.digest}` : null,
  ].filter(Boolean);

  return lines.join("\n");
}

export function appendReportContext(message: string, reportContext?: string): string {
  const trimmedMessage = message.trim();
  const trimmedContext = reportContext?.trim();

  if (!trimmedContext) {
    return trimmedMessage;
  }

  return `${trimmedMessage}\n\n---\n${trimmedContext}`;
}
