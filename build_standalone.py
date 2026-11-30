"""Put the studio and its component in one portable HTML file."""
import argparse
from pathlib import Path


ROOT = Path(__file__).resolve().parent


def build(output):
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "studio.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="studio.css">', "<style>\n" + css + "\n</style>")
    scripts = []
    for filename in ["dgx-orb.js", "studio.js"]:
        html = html.replace(f'  <script defer src="{filename}"></script>\n', "")
        code = (ROOT / filename).read_text(encoding="utf-8").replace("</script", r"<\/script")
        scripts.append("<script>\n" + code + "\n</script>")
    license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
    output.write_text(html.replace("</body>", "<!--\n" + license_text + "\n-->\n" + "\n".join(scripts) + "\n</body>"), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=ROOT / "DGX Agent Orbs.html")
    build(parser.parse_args().output)
