"""Apply exact text edits to the application file, keeping its line endings.

  python tools/review/patch.py insert-before "function addVirageChalet(){" snippet.js
  python tools/review/patch.py replace-function addLowerVillardChalet snippet.js

insert-before: the anchor must occur exactly once. replace-function: replaces the top-level
`function NAME(...){ ... }` block (and the comment lines directly above it when the snippet starts
with a comment) with the snippet.
"""
import re, sys
from pathlib import Path
from common import HTML, write_html


def load():
    text = HTML.read_bytes().decode("utf8")
    return text, ("\r\n" if "\r\n" in text[:50000] else "\n")


def function_span(text, name):
    m = re.search(r"^(?:async )?function " + re.escape(name) + r"\(", text, re.M)
    if not m:
        raise SystemExit(f"function {name} not found")
    end = re.search(r"^\}\r?\n", text[m.start():], re.M)
    start = m.start()
    # include the comment block directly above
    lines = text[:start].split("\n")
    while len(lines) > 1 and lines[-2].lstrip().startswith("//"):
        start -= len(lines[-2]) + 1
        lines.pop(-2)
    return start, m.start() + end.end()


def main():
    mode, target, snippet_path = sys.argv[1:4]
    text, nl = load()
    snippet = Path(snippet_path).read_text(encoding="utf8").replace("\r\n", "\n").replace("\n", nl)
    if mode == "insert-before":
        if text.count(target) != 1:
            raise SystemExit(f"anchor occurs {text.count(target)} times")
        text = text.replace(target, snippet + target)
    elif mode == "replace-function":
        a, b = function_span(text, target)
        text = text[:a] + snippet + text[b:]
    else:
        raise SystemExit("unknown mode")
    write_html(text.encode("utf8"))
    print(mode, target, "ok;", len(snippet), "chars")


if __name__ == "__main__":
    main()
