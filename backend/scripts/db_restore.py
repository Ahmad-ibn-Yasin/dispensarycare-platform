"""
Verify or restore a compressed DispensaryCare database backup snapshot (.json.gz).
Defaults to --dry-run unless --apply is explicitly passed.
"""
import argparse
import gzip
import json
import os
import sys
import tempfile
from collections import Counter
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "dispensarycare.settings")

import django  # noqa: E402

django.setup()

from django.core.management import call_command  # noqa: E402
from django.db import transaction  # noqa: E402


def verify_and_restore(backup_file: Path, apply_changes: bool = False) -> dict[str, int]:
    if not backup_file.exists():
        raise FileNotFoundError(f"Backup file not found: {backup_file}")

    with gzip.open(backup_file, "rb") as gz:
        raw_bytes = gz.read()

    records = json.loads(raw_bytes.decode("utf-8"))
    if not isinstance(records, list):
        raise ValueError("Invalid backup format: expected a JSON array of serialized objects.")

    counts = Counter(item.get("model", "unknown") for item in records)

    if apply_changes:
        with tempfile.NamedTemporaryFile("wb", suffix=".json", delete=False) as tmp:
            tmp.write(raw_bytes)
            tmp_path = Path(tmp.name)
        try:
            with transaction.atomic():
                call_command("loaddata", str(tmp_path), verbosity=1)
        finally:
            tmp_path.unlink(missing_ok=True)

    return dict(sorted(counts.items()))


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify or restore DispensaryCare DB backup.")
    parser.add_argument("backup_file", type=Path, help="Path to .json.gz backup file")
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Actually load data into the active database (default is dry-run verification).",
    )
    args = parser.parse_args()

    summary = verify_and_restore(args.backup_file, apply_changes=args.apply)
    mode = "RESTORED" if args.apply else "DRY-RUN VERIFIED"
    print(f"{mode}: {sum(summary.values())} total records across {len(summary)} models.")
    for model_name, count in summary.items():
        print(f"  - {model_name}: {count}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
