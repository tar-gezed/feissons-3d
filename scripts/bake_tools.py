"""Shared by the bakes that run in the built page (bake_wall_shade.py, bake_pane_views.py): what they were made from, and
compression on every core."""
import hashlib
import json
import os
import struct
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAMP = ROOT / "scripts" / "village-bake-stamp.json"
# Written by the bakes themselves, or from their results.
OUTPUTS = {"metadata.json", "pane-views.json", "pane_views.webp", "pane_depths.webp", "ground_sky.webp", "wall-shade-rich.bin.gz", "wall-shade-light.bin.gz"}


def inputs(*folders: str) -> str:
    """Hash of the files of these folders, line ends aside."""
    digest = hashlib.sha256()
    for path in sorted(p for folder in folders for p in (ROOT / folder).rglob("*") if p.is_file() and p.name not in OUTPUTS):
        data = path.read_bytes()
        if path.suffix in (".js", ".glsl", ".wgsl", ".json"):
            data = data.replace(b"\r\n", b"\n")
        digest.update(f"{path.relative_to(ROOT).as_posix()} {hashlib.sha256(data).hexdigest()}\n".encode())
    return digest.hexdigest()


def stamps() -> dict:
    return json.loads(STAMP.read_text(encoding="utf8")) if STAMP.exists() else {}


def stamp(name: str, value: str) -> None:
    STAMP.write_text(json.dumps({**stamps(), name: value}, indent=2, sort_keys=True) + "\n", encoding="utf8", newline="\n")


def wait_for(page, condition: str, seconds: int = 900) -> None:
    """Waits for the page, but not after an error in it."""
    for _ in range(seconds * 4):
        if page.faults:
            raise SystemExit(f"the page failed: {page.faults[0]}")
        if page.evaluate(f"Boolean({condition})"):
            return
        page.wait_for_timeout(250)
    raise SystemExit(f"nothing after {seconds} s: {condition}")


def watch(page) -> None:
    """Keeps the errors of a page for wait_for()."""
    page.faults = []
    page.on("pageerror", lambda error: page.faults.append(str(error)[:600]))
    page.on("console", lambda message: page.faults.append(message.text[:600]) if message.type == "error" else None)


def pack(raw: bytes, block: int = 1 << 18) -> bytes:
    """gzip in one member, blocks packed side by side; each knows the 32 KB before it, so that nothing is lost in size."""
    starts = range(0, max(1, len(raw)), block)

    def part(at: int) -> bytes:
        packer = zlib.compressobj(9, zlib.DEFLATED, -15, 9, zlib.Z_DEFAULT_STRATEGY, raw[max(0, at - 32768):at])
        return packer.compress(raw[at:at + block]) + packer.flush(zlib.Z_FINISH if at == starts[-1] else zlib.Z_SYNC_FLUSH)

    with ThreadPoolExecutor(os.cpu_count()) as pool:
        body = b"".join(pool.map(part, starts))
    return b"\x1f\x8b\x08\0\0\0\0\0\x02\xff" + body + struct.pack("<II", zlib.crc32(raw), len(raw) & 0xFFFFFFFF)
