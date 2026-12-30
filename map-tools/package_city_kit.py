"""Build a clean, reproducible Pixel City starter archive with Python 3.11+."""
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import tomllib
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "pixel-city-kit"
NAME = "Pixel-City-Starter"
DEMO = "examples/demo/preview.html"
FILES = ("README.md", "AGENTS.md", "learning.md", "city.template.json",
         "tools/check_city.py", "tools/preview.html.in",
         "examples/demo/city.json", "examples/demo/data/map.geojson")
ROLES = ("lead", "geo-engineer", "3d-architect", "art-director", "environment", "mobility",
         "render-engine", "interface", "community", "historian", "qa")


def check(ok, message):
    if not ok:
        raise ValueError(message)


def read(path):
    file = KIT / path
    check(file.resolve() == file, f"Expected a regular project file at {path}")
    return file.read_text(encoding="utf-8")


def gather():
    # Explicit list only. Never traverse a creator's assets, credentials or working data.
    files = {path: read(path) for path in FILES}
    check(not any(json.loads(files["city.template.json"]).values()), "Remove local city settings")
    _, heading, history = files["learning.md"].partition("## Iterations")
    check(heading and not history.strip(), "Distribute only an empty iteration template")
    roster = {p.stem.removeprefix("kolkata-") for p in (ROOT/".codex/agents").glob("kolkata-*.toml")}
    check(roster == set(ROLES), "Review the portable roster after a team change")
    for role in ROLES:
        name = "city-" + role
        agent = f".codex/agents/{name}.toml"
        skill = f".agents/skills/{name}/SKILL.md"
        ui = f".agents/skills/{name}/agents/openai.yaml"
        for path in (agent, skill, ui):
            files[path] = read(path)
        record = tomllib.loads(files[agent])
        check(record["name"] == name and record["description"] and
              skill in record["developer_instructions"], f"Invalid role in {agent}")
        check(files[skill].startswith("---\nname: " + name + "\ndescription: "), f"Bad skill {skill}")
        check("$"+name+" " in files[ui] and "$"+name in files["AGENTS.md"], f"Missing shortcut {name}")
    for path, content in files.items():
        for token in ("kolkata", "c:\\users\\", "appgprj_", "chatgpt.site", "/users/kiit"):
            check(token not in content.lower(), f"Review project-specific content in {path}")
    return files


def build():
    files = gather()
    # Run from a separate directory so a local city profile can never supply the demo.
    with TemporaryDirectory(prefix="pixel-city-build-") as work:
        project = Path(work) / NAME
        for path, content in files.items():
            target = project / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content.encode())
        subprocess.run([sys.executable, "-X", "utf8", "tools/check_city.py", "--demo",
                        "--html", DEMO], cwd=project, check=True)
        files[DEMO] = (project / DEMO).read_text(encoding="utf-8")
    buffer = BytesIO()
    with ZipFile(buffer, "w", compression=ZIP_DEFLATED) as output:
        for path, content in sorted(files.items()):
            item = ZipInfo(f"{NAME}/{path}")
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            output.writestr(item, content.encode(), compress_type=ZIP_DEFLATED)
    for target, data in [(KIT / DEMO, files[DEMO].encode()), (ROOT / f"{NAME}.zip", buffer.getvalue())]:
        check(target.resolve() == target, f"Refusing to write through a link at {target.name}")
        if not target.exists() or target.read_bytes() != data:
            target.write_bytes(data)
    print(f"{NAME}.zip ready. {len(files)} files, {len(ROLES)} role and skill pairs.")


if __name__ == "__main__":
    build()
