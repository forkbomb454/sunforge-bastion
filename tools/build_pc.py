"""Packs the whole game into one HTML file for a computer. Double-click it to play; it needs no internet and no install.

    python3 tools/build_pc.py            # writes dist/sunforge-bastion-pc.html

Browsers refuse to load script files from a double-clicked page, so every module travels inside the page
and an import map tells the browser which is which.
"""
import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / "sunforge-bastion-pc.html"
IMPORT = re.compile(r"""^(\s*(?:import|export)\b[^'";]*?(?:from\s*)?)(['"])(\.{1,2}/[^'"]+)\2""", re.M)
mimetypes.add_type("font/woff2", ".woff2")


def data_url(kind, raw):
    return f"data:{kind};base64,{base64.b64encode(raw).decode()}"


def name_of(path):
    return "game/" + path.relative_to(ROOT / "src").as_posix()


def collect(entry):
    """Every module reachable from the entry, with relative imports turned into names from the import map."""
    found, todo = {}, [entry]
    while todo:
        path = todo.pop()
        if name_of(path) in found:
            continue

        def rename(m, here=path):
            target = (here.parent / m[3]).resolve()
            if not target.is_file():
                raise SystemExit(f"{here}: cannot find {m[3]}")
            todo.append(target)
            return f"{m[1]}{m[2]}{name_of(target)}{m[2]}"

        found[name_of(path)] = IMPORT.sub(rename, path.read_text(encoding="utf-8"))
    return found


def stylesheet(href):
    path = (ROOT / href).resolve()

    def inline(m):
        asset = m[2]
        if asset.startswith(("data:", "#")):
            return m[0]
        file = (path.parent / asset).resolve()
        return f'url("{data_url(mimetypes.guess_type(file.name)[0], file.read_bytes())}")'

    return "<style>\n" + re.sub(r"""url\((['"]?)([^'")]+)\1\)""", inline, path.read_text(encoding="utf-8")) + "\n</style>"


def main():
    modules = collect(ROOT / "src" / "main.js")
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    page = re.sub(r"\s*<link rel=\"preload\"[^>]*>", "", page)
    page = re.sub(r"<link rel=\"stylesheet\" href=\"([^\"]+)\">", lambda m: stylesheet(m[1]), page)
    imports = {n: data_url("text/javascript", code.encode("utf-8")) for n, code in modules.items()}
    # The Android download link leads nowhere from a single file
    boot = ('<style>.app-link { display: none !important; }</style>\n'
            f'  <script type="importmap">{json.dumps({"imports": imports})}</script>\n'
            '  <script type="module">import "game/main.js";</script>')
    page, swapped = re.subn(r"<script type=\"module\" src=\"\./src/main\.js\"></script>", lambda _: boot, page)
    if swapped != 1:
        raise SystemExit("index.html no longer starts the game the expected way")
    if left := re.findall(r"""(?:src|href)=["']\./[^"']+|url\(['"]?(?!["']?data:|["']?(?:#|%23))[^)]{0,60}""", re.sub(r'<script type="importmap">.*?</script>', "", page, flags=re.S)):
        raise SystemExit(f"These files would be missing on the computer: {left[:5]}")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(page, encoding="utf-8")
    print(f"{OUT} ({OUT.stat().st_size / 1e6:.1f} MB, {len(modules)} modules)")


if __name__ == "__main__":
    main()
