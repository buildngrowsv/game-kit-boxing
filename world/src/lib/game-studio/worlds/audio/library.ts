import { GAME_PART_BYTES } from "../../web-package-layout";

export async function packageBytes(url: string, signal: AbortSignal, limit = GAME_PART_BYTES) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) return null;
  signal.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit) return null;
    const chunks: Uint8Array[] = [];
    const reader = response.body.getReader();
    let size = 0;
    while (!controller.signal.aborted) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > limit) return null;
      chunks.push(part.value);
    }
    if (!size || controller.signal.aborted) return null;
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes.buffer;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", abort);
    abort();
  }
}
