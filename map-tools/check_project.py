"""Run read-only checks on a fresh checkout using Python and Node.js."""
from pathlib import Path
import ast
import json
import shutil
import sqlite3
import subprocess
import sys
import tomllib

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "pixel-kolkata"


def run(*args):
    subprocess.run(args, check=True, cwd=ROOT)


def main():
    node = shutil.which("node")
    if not node:
        sys.exit("Install Node.js 20 or newer to run the JavaScript checks.")

    for path in [*Path(__file__).parent.glob("*.py"), ROOT / "examples/bbd-bagh/build_bbd_bagh.py"]:
        ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    for path in [APP / "viewer.js", APP / "deep-zoom.js", *sorted((APP / "worker").glob("*.js")), *sorted((APP / "dist").glob("*/*.js"))]:
        run(node, "--check", str(path))

    for project, prefix in [(ROOT, "kolkata"), (ROOT / "pixel-city-kit", "city")]:
        roles = sorted((project / ".codex/agents").glob(f"{prefix}-*.toml"))
        if len(roles) != 11:
            sys.exit(f"Expected 11 agent definitions for {prefix}.")
        for file in roles:
            role = tomllib.loads(file.read_text(encoding="utf-8"))
            skill = project / ".agents/skills" / file.stem / "SKILL.md"
            if role.get("name") != file.stem or not skill.is_file():
                sys.exit(f"Missing or mismatched workflow for {file.stem}.")

    with sqlite3.connect(":memory:") as db:
        for migration in sorted((APP / "drizzle").glob("*.sql")):
            db.executescript(migration.read_text(encoding="utf-8"))
        tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not {"memories", "traffic", "feedback"} <= tables:
            sys.exit("Community tables are missing after the migrations.")

    manifest = json.loads((APP / "dist/client/data/map.json").read_bytes())
    if not manifest.get("attribution") or not manifest.get("licence"):
        sys.exit("Missing map attribution.")
    run(sys.executable, "-X", "utf8", ".agents/skills/kolkata-qa/scripts/check_map.py")
    run(sys.executable, "-X", "utf8", "map-tools/check_scenery.py")
    run(sys.executable, "-X", "utf8", "map-tools/check_venues.py")
    run(node, "map-tools/check_train_service.mjs")
    run(sys.executable, "-X", "utf8", "pixel-city-kit/tools/check_city.py", "--demo")
    print("PASS  Application syntax, migrations, agent workflows and map checks")


if __name__ == "__main__":
    main()
