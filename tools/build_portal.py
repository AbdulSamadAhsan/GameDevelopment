"""Build the self-contained HTML5 upload with a browser-local scoreboard."""
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
ASSETS = """
game.css arcade.css battle.css mobile.css
logo.js bunny.js friends.js bosses.js arena.js hurdles.js audio.js
engine.js touch.js game.js local-scores.js
star.svg jersey.ttf OFL.txt valley.webp valley-mobile.webp
island.webp ridge.webp frost.webp starfall.webp
""".split()


def standalone_page():
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    for original, replacement, count in [
        ('src="scores.js"', 'src="local-scores.js"', 1),
        ('climb the global leaderboard', 'beat all four bosses', 1),
        ('Leaderboard', 'Best runs', 3),
        ('Global top 50', 'Local top 10', 1),
        ('<span>Player</span>', '<span>Hero</span>', 1)
    ]:
        if page.count(original) != count:
            raise ValueError(f"Update portal substitution for {original!r}")
        page = page.replace(original, replacement)
    start = page.index('      <form id="postScore"')
    end = page.index('    </dialog>', page.index('<button id="remove"', start))
    return page[:start] + page[end:]


def build(destination):
    files = {"index.html": standalone_page().encode("utf-8")}
    files.update({name: (ROOT / name).read_bytes() for name in ASSETS})
    for name, data in files.items():
        if name.endswith((".html", ".css")):
            for ref in re.findall(r"""(?:src=|href=|url\()['"]?([^'") >]+)""", data.decode()):
                if not ref.startswith('#') and ref not in files:
                    raise ValueError(f"{name} references missing file {ref!r}")
    with ZipFile(destination, "w") as archive:
        for name, data in files.items():
            archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED, compresslevel=9)
    print(f"Built {destination} with {len(files)} files ({destination.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "Skyhop-CrazyGames.zip")
