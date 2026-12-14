#!/usr/bin/env python3
"""Assert each actual A4 proof page contains its own plate number and footer."""
import re
import subprocess
import sys
from pathlib import Path


def verify(path):
    text = subprocess.check_output(["pdftotext", "-layout", str(path), "-"], text=True)
    pages = [p for p in text.split("\f") if p.strip()]
    if len(pages) != 8:
        raise ValueError(f"{path}: expected 8 nonblank pages, got {len(pages)}")
    for n, page in enumerate(pages, 1):
        top = re.findall(r"PLATE\s+(\d{2})", page)
        foot = re.findall(r"(?m)^.*?\b(\d{2})\s*/\s*08\s*$", page)
        expected = [f"{n:02d}"]
        if top != expected or foot != expected:
            raise ValueError(f"{path}: page {n} header/footer mismatch {top} / {foot}")
        if "公開・販売不可" not in page or "独立審査前" not in page:
            raise ValueError(f"{path}: page {n} missing review warning")
    print(f"PASS {path}: 8 canonical plates with their own review footers")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: check-plate-pagination.py proof.pdf [...]")
    for arg in sys.argv[1:]:
        verify(Path(arg))
