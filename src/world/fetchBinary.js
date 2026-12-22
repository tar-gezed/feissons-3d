const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_RETRIES = 2;
const DEFAULT_BASE_DELAY_MS = 350;

function makeTimeoutError(url, timeoutMs) {
  const err = new Error(`Fetch timeout after ${timeoutMs} ms for ${url}`);
  err.name = "TimeoutError";
  return err;
}

function makeAbortError(reason) {
  if (reason instanceof Error) return reason;
  const err = new Error(typeof reason === "string" ? reason : "The operation was aborted.");
  err.name = "AbortError";
  return err;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithRetry(
  url,
  {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = DEFAULT_RETRIES,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    parse = null,
    signal: outerSignal = undefined,
    ...fetchOptions
  } = {}
) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (outerSignal?.aborted) {
      throw Object.assign(makeAbortError(outerSignal.reason), { nonRetryable: true });
    }
    const controller = new AbortController();
    let timer = 0;
    let onOuterAbort = null;
    if (outerSignal) {
      onOuterAbort = () => controller.abort(outerSignal.reason);
      outerSignal.addEventListener("abort", onOuterAbort, { once: true });
    }
    if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
      timer = setTimeout(() => controller.abort(makeTimeoutError(url, timeoutMs)), timeoutMs);
    }

    try {
      const res = await fetch(url, { ...fetchOptions, signal: controller.signal });
      if (!res.ok) {
        const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
        const err = new Error(`Failed to fetch ${url}: ${res.status}`);
        err.status = res.status;
        err.nonRetryable = !retryable;
        throw err;
      }
      return parse ? await parse(res) : res;
    } catch (err) {
      lastErr = err;
      if (outerSignal?.aborted || err?.nonRetryable || attempt >= retries) {
        throw err;
      }
      const jitter = Math.random() * 100;
      await sleep(baseDelayMs * 2 ** attempt + jitter);
    } finally {
      clearTimeout(timer);
      if (outerSignal && onOuterAbort) {
        outerSignal.removeEventListener("abort", onOuterAbort);
      }
    }
  }
  throw lastErr;
}

async function parseArrayBufferResponse(res, url) {
  const ce = (res.headers?.get?.("content-encoding") || "").toLowerCase();
  if (ce.includes("gzip") || !/\.gz(?:$|[?#])/i.test(url)) {
    return res.arrayBuffer();
  }
  if (typeof DecompressionStream !== "function") {
    throw Object.assign(
      new Error("Native DecompressionStream('gzip') is required to decode .bin.gz assets."),
      { nonRetryable: true }
    );
  }
  const stream = res.body
    ? res.body.pipeThrough(new DecompressionStream("gzip"))
    : new Response(await res.arrayBuffer()).body.pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).arrayBuffer();
}

export async function fetchArrayBuffer(url, opts = {}) {
  return fetchWithRetry(url, {
    ...opts,
    parse: (res) => parseArrayBufferResponse(res, url),
  });
}

/** An <img>, decoded. One lost connection must not stop the whole scene: same retries as the binary assets. */
export async function loadImage(url, { retries = DEFAULT_RETRIES, baseDelayMs = DEFAULT_BASE_DELAY_MS, createImage = () => new Image() } = {}) {
  for (let attempt = 0; ; attempt++) {
    const img = createImage();
    img.decoding = "async";
    img.src = url;
    try {
      await img.decode();
      return img;
    } catch (err) {
      if (attempt >= retries) throw new Error(`Failed to load image ${url}`, { cause: err });
      await sleep(baseDelayMs * 2 ** attempt + Math.random() * 100);
    }
  }
}
