"""Shared HTTP / local target resolution for tools/perf/ and tools/review/.

Supports:
  - http:// and https:// URLs (passed through directly)
  - Built Vite directories such as dist/ or dist/index.html (default modular target,
    served via an ephemeral local ThreadingHTTPServer on 127.0.0.1)
  - Frozen legacy archive Feissons-sur-Salins.html (preserved as file:// URI when explicitly requested)
"""
from __future__ import annotations

import contextlib
import functools
import http.server
import posixpath
import re
import threading
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

DEFAULT_EXTENSIONS_MAP = {
    "": "application/octet-stream",
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    # NEVER emit Content-Encoding: gzip for .gz so DecompressionStream("gzip") receives raw gzip bytes.
    ".gz": "application/octet-stream",
    ".bin": "application/octet-stream",
    ".glsl": "text/plain; charset=utf-8",
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".wasm": "application/wasm",
}


class _QuietHTTPServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    # The page asks for dozens of files at once; the default backlog of 5 refuses some of them.
    request_queue_size = 128

    def handle_error(self, request, client_address):
        import sys
        _, exc, _ = sys.exc_info()
        if isinstance(exc, ConnectionError):
            return
        super().handle_error(request, client_address)


class _StaticHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = DEFAULT_EXTENSIONS_MAP

    def log_message(self, format, *args):  # noqa: A002
        pass

    def guess_type(self, path):
        _, ext = posixpath.splitext(path)
        return self.extensions_map.get(ext.lower(), "application/octet-stream")

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def is_http_url(target: str | Path) -> bool:
    return urlsplit(str(target)).scheme.lower() in ("http", "https")


def target_label(target: str | Path) -> str:
    s = str(target)
    if is_http_url(s):
        return s
    p = Path(s)
    return p.name or s


def with_query_params(url: str, **params) -> str:
    parts = urlsplit(url)
    query_items = parse_qsl(parts.query, keep_blank_values=True)
    updates = {k: str(v) for k, v in params.items() if v is not None}
    merged = [(k, v) for k, v in query_items if k not in updates]
    for k, v in updates.items():
        merged.append((k, v))
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(merged), parts.fragment))


_MAX_FULL_HTML_BYTES = 1_048_576
_HTML_HEAD_BYTES = 4096
_HTML_TAIL_BYTES = 32768
_VITE_DEV_SRC_RE = re.compile(r"""\bsrc\s*=\s*(['"])\.?/src/main\.js\1""")
_MODULE_SCRIPT_RE = re.compile(r"""<script\b[^>]*\btype\s*=\s*(['"]?)module\1""", re.IGNORECASE)


def _read_html_snippet(path: Path) -> str:
    size = path.stat().st_size
    if size <= _MAX_FULL_HTML_BYTES:
        return path.read_text(encoding="utf-8", errors="ignore")
    with path.open("rb") as f:
        head = f.read(_HTML_HEAD_BYTES)
        f.seek(max(0, size - _HTML_TAIL_BYTES))
        tail = f.read(_HTML_TAIL_BYTES)
    return (head + b"\n" + tail).decode("utf-8", errors="ignore")


def _is_vite_dev_html(snippet: str) -> bool:
    return bool(_VITE_DEV_SRC_RE.search(snippet))


def _is_modular_html(snippet: str) -> bool:
    return bool(_MODULE_SCRIPT_RE.search(snippet))


@contextlib.contextmanager
def open_target_url(target: str | Path, force_http: bool = False):
    if is_http_url(target):
        yield str(target)
        return

    p = Path(target)
    if not p.exists():
        raise FileNotFoundError(f"Target not found: {p}")

    if p.is_dir():
        index = p / "index.html"
        if not index.is_file():
            raise FileNotFoundError(f"Directory target missing index.html: {p}")
        snippet = _read_html_snippet(index)
        if _is_vite_dev_html(snippet):
            raise RuntimeError(
                f"Root dev index.html ({index}) requires a running Vite dev server "
                "(pass http://127.0.0.1:5173/ or dist/)."
            )
        serve_dir = p.resolve()
        rel_url = "index.html"
    elif p.is_file():
        snippet = _read_html_snippet(p)
        if _is_vite_dev_html(snippet):
            raise RuntimeError(
                f"Root dev index.html ({p}) requires a running Vite dev server "
                "(pass http://127.0.0.1:5173/ or dist/)."
            )
        if not force_http and not _is_modular_html(snippet):
            yield p.resolve().as_uri()
            return
        serve_dir = p.resolve().parent
        rel_url = p.name
    else:
        raise FileNotFoundError(f"Unsupported target: {p}")

    handler = functools.partial(_StaticHandler, directory=str(serve_dir))
    httpd = _QuietHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{port}/{rel_url}"
    finally:
        httpd.shutdown()
        httpd.server_close()
        thread.join(timeout=2)
