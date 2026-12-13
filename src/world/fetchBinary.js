export async function fetchArrayBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const ce = (res.headers.get("content-encoding") || "").toLowerCase();
  if (ce.includes("gzip") || !/\.gz(?:$|[?#])/i.test(url)) {
    return res.arrayBuffer();
  }
  if (typeof DecompressionStream !== "function") {
    throw new Error("Native DecompressionStream('gzip') is required to decode .bin.gz assets.");
  }
  const stream = res.body
    ? res.body.pipeThrough(new DecompressionStream("gzip"))
    : new Response(await res.arrayBuffer()).body.pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).arrayBuffer();
}
