/**
 * PDF text extraction using pdfjs-dist (client-side, no server needed).
 *
 * These functions use dynamic imports so pdfjs-dist and expo-file-system
 * are not bundled unless the consuming app actually uses PDF features.
 * The consuming app must install pdfjs-dist and configure the worker.
 */

export async function extractTextFromPdf(
  source: ArrayBuffer | Uint8Array,
  onProgress?: (page: number, total: number) => void,
): Promise<string> {
  const { getDocument } = await import('pdfjs-dist');

  const loadingTask = getDocument({ data: source });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];
  const total = pdf.numPages;

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    onProgress?.(pageNum, total);
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    pages.push(pageText);
  }

  return pages.join('\n\n').replace(/\s{3,}/g, ' ').trim();
}

export async function fileToArrayBuffer(
  uri: string,
  isWeb = false,
): Promise<ArrayBuffer> {
  if (isWeb) {
    const res = await fetch(uri);
    return res.arrayBuffer();
  }

  // expo-file-system is a peer dep — only available in Expo environments
  const FileSystem = await import('expo-file-system');
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
