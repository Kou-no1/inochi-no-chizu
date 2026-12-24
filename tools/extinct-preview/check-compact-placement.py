#!/usr/bin/env python3
"""Check embedded raster dimensions and physical PPI of compact technical proofs."""
import argparse
import subprocess


def verify(path, expected_images):
    report = subprocess.check_output(["pdfimages", "-list", path], text=True)
    rows = [line.split() for line in report.splitlines()[2:] if line.strip()]
    images = [r for r in rows if len(r) >= 14 and r[2] == "image"]
    if len(images) != expected_images:
        raise ValueError(f"{path}: expected {expected_images} artwork images; got {len(images)}")
    for row in images:
        width, height = map(int, row[3:5])
        x_ppi, y_ppi = map(int, row[12:14])
        if (width, height) != (1536, 1024) or not (324 <= x_ppi <= 326 and 324 <= y_ppi <= 326):
            raise ValueError(f"{path}: unexpected embedded image size or PPI: {row}")
    print(f"PASS {path}: {len(images)} images retain 1536×1024 px, physical PPI ~325")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--images", type=int, required=True)
    parser.add_argument("pdf", nargs="+")
    args = parser.parse_args()
    for path in args.pdf:
        verify(path, args.images)
