#!/usr/bin/env python3
"""Generate the course index and one offline-compatible script per chapter."""
import hashlib
import json
from pathlib import Path
import re

BASE = Path(__file__).resolve().parents[1]


def strip_frontmatter(md: str) -> str:
    m = re.match(r"^---\n.*?\n---\n", md, re.S)
    return md[m.end():].lstrip("\n") if m else md


def write_script(path, name, value):
    payload = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    path.write_text(f"window.{name} = {payload};\n", encoding="utf-8")


def main():
    manifest = json.loads((BASE / "manifest.json").read_text(encoding="utf-8"))
    modules = []
    for module in manifest["modules"]:
        chapters = []
        for chapter in module["chapters"]:
            source = BASE / chapter["file"]
            markdown = strip_frontmatter(source.read_text(encoding="utf-8"))
            script = source.with_suffix(".js")
            write_script(script, "__PUPSIKS_CHAPTER__", markdown)

            relative_script = script.relative_to(BASE).as_posix()
            version = hashlib.sha256(markdown.encode()).hexdigest()[:12]
            metadata = {
                key: chapter[key] for key in ("slug", "title", "subtitle", "widgets")
            }
            metadata["script"] = f"{relative_script}?v={version}"
            chapters.append(metadata)
        modules.append({"id": module["id"], "chapters": chapters})

    write_script(BASE / "preview-data.js", "__PUPSIKS_COURSE__", modules)
    print(f"Built course index and {sum(len(module['chapters']) for module in modules)} chapters")


if __name__ == "__main__":
    main()
