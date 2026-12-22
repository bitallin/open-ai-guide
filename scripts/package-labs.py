"""Build a reproducible, allowlisted teaching archive, never a run directory."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

base = Path(__file__).resolve().parents[1]
dest = base / "public" / "downloads"
dest.mkdir(parents=True, exist_ok=True)
files = ["README.md", "requirements.txt", "verify.py", "reference.json", "practice.py", "probe.py",
         "lab/__init__.py", "lab/__main__.py", "lab/training.py", "lab/agent.py",
         "tests/test_practice.py", "tests/test_agent.py", "tests/test_training.py"]
with ZipFile(dest / "guide-labs.zip", "w") as archive:
    for name in files:
        info = ZipInfo("guide-labs/" + name)
        info.external_attr = 0o100644 << 16
        archive.writestr(info, (base / "labs" / name).read_bytes(), compress_type=ZIP_DEFLATED)

# Never ship generated data, local venv files or an incomplete archive.
with ZipFile(dest / "guide-labs.zip") as archive:
    if archive.testzip() is not None or len(archive.namelist()) != len(files):
        raise ValueError("Invalid lab archive")
