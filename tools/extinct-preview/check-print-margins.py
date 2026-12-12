#!/usr/bin/env python3
"""Verify the outer paper margin on every A4 proof using actual PDF rendering."""
import re
import subprocess
import sys
from pathlib import Path


def run(*args):
    return subprocess.check_output(args)


def verify(path):
    info = run("pdfinfo", str(path)).decode("utf-8")
    pages = int(re.search(r"^Pages:\s+(\d+)", info, re.M).group(1))
    for page in range(1, pages + 1):
        ppm = run("pdftoppm", "-r", "72", "-f", str(page), "-l", str(page),
                  "-singlefile", str(path))
        header = re.match(rb"P6\s+(\d+)\s+(\d+)\s+255\r?\n", ppm)
        if not header:
            raise ValueError(f"{path}: unexpected PPM format")
        width, height = map(int, header.groups())
        pixels = ppm[header.end():]
        if len(pixels) != width * height * 3:
            raise ValueError(f"{path}: invalid raster size")
        if not (abs(width - 595) <= 2 and abs(height - 842) <= 2):
            raise ValueError(f"{path}: page {page} is not A4")
        # 2–5mm inside the page edges; outside the 10mm content margins.
        points = [(x, y) for x in (7, 14, width-8, width-15)
                  for y in (7, 14, height//4, height//2, height*3//4,
                            height-8, height-15)]
        points += [(x, y) for y in (7, 14, height-8, height-15)
                   for x in (width//4, width//2, width*3//4)]
        for x, y in points:
            rgb = pixels[(y*width+x)*3:(y*width+x)*3+3]
            if min(rgb) < 245:
                raise ValueError(f"{path}: page {page} dark paper margin at {x},{y}: {tuple(rgb)}")
    print(f"PASS {path}: {pages} A4 pages, white outer margins")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: check-print-margins.py proof.pdf [...]")
    for arg in sys.argv[1:]:
        verify(Path(arg))
