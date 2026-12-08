#!/usr/bin/env python3
"""Bundle manifest.json and chapters/*.md into preview-data.js for offline index.html viewing."""
import json
import os
import re

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def strip_frontmatter(md: str) -> str:
    m = re.match(r"^---\n.*?\n---\n", md, re.S)
    return md[m.end():].lstrip("\n") if m else md


def main():
    manifest_path = os.path.join(BASE, "manifest.json")
    with open(manifest_path, encoding="utf-8") as f:
        manifest = json.load(f)

    chapters_body = {}
    for mod in manifest.get("modules", []):
        for ch in mod.get("chapters", []):
            ch_path = os.path.join(BASE, ch["file"])
            with open(ch_path, encoding="utf-8") as f:
                chapters_body[ch["id"]] = strip_frontmatter(f.read())

    payload = {"manifest": manifest, "chapters": chapters_body}
    out_path = os.path.join(BASE, "preview-data.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("window.__PUPSIKS_DOCS__ = ")
        json.dump(payload, f, ensure_ascii=False)
        f.write(";\n")
    print(f"Built {out_path} ({len(chapters_body)} chapters)")


if __name__ == "__main__":
    main()
