#!/usr/bin/env python3
"""Encode captured Motion Edition frames as paired macOS Live Photo resources."""
import argparse
import json
import subprocess
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor, as_completed
from pathlib import Path

import numpy as np
from PIL import Image, ImageCms

HERE = Path(__file__).resolve().parent


def smooth(values):
    values = np.clip(values, 0, 1)
    return values * values * (3 - 2 * values)


def prepare_frame(source, target, crop):
    if source.exists():
        with Image.open(source) as image:
            rgb = np.array(image.convert('RGB').crop(crop), dtype=np.float32)
    else:
        top = source.with_name(f'{source.stem}-top.jpg')
        bottom = source.with_name(f'{source.stem}-bottom.jpg')
        with Image.open(top) as upper, Image.open(bottom) as lower:
            if upper.size != (2880, 1440) or lower.size != upper.size:
                raise ValueError(f'Unexpected viewport tile dimensions: {upper.size}, {lower.size}')
            image = Image.new('RGB', (2880, 2880))
            image.paste(upper, (0, 0))
            image.paste(lower, (0, 1440))
            rgb = np.array(image.crop(crop), dtype=np.float32)
    # Source capture had a slight near-white green/yellow bias. Keep dark ink and
    # saturated colours unchanged; raise neutral R/B by at most 1/2 code values.
    light = rgb.mean(2)
    spread = rgb.max(2) - rgb.min(2)
    weight = smooth((light - 165) / 55) * (1 - smooth((spread - 10) / 25))
    rgb[:, :, 0] += weight
    rgb[:, :, 2] += 2 * weight
    image = Image.fromarray(np.clip(np.rint(rgb), 0, 255).astype(np.uint8))
    temporary = target.with_suffix('.tmp')
    image.save(temporary, format='PNG', compress_level=1)
    temporary.replace(target)


def encode_plan(plan, spec, frames_root, output, encoder, watch):
    root = frames_root / plan['number']
    stem = output / f"{plan['number']}-{plan['name']}-Live"
    marker = root / 'encoded'
    jpg, mov = stem.with_suffix('.JPG'), stem.with_suffix('.MOV')
    if marker.exists() and jpg.exists() and mov.exists() and marker.read_text().strip() == str(stem):
        return f"SKIPPED {plan['number']}: already completed"
    if jpg.exists() or mov.exists():
        raise FileExistsError(f'Output already exists without completion marker: {stem}. Choose another output directory or move the old pair first.')
    while not (root / 'ready').exists():
        if not watch:
            raise FileNotFoundError(f'Capture is not complete: {root}/ready')
        time.sleep(0.5)
    frames = root / 'frames'
    frames.mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as preparation:
        pending = [preparation.submit(prepare_frame, root / 'full' / f'{index:04}.jpg', frames / f'{index:04}.png', spec['crop'])
                   for index in range(spec['frameCount']) if not (frames / f'{index:04}.png').exists()]
        for future in as_completed(pending):
            future.result()
    subprocess.run([str(encoder), 'encode', str(frames), str(stem), str(spec['fps']), str(plan['still'])], check=True)
    # Keep pairing EXIF while avoiding another near-white RGB -> YCbCr round trip.
    with Image.open(jpg) as old:
        exif = old.info['exif']
    with Image.open(frames / f"{plan['still']:04}.png") as cover:
        cover.save(jpg, format='JPEG', quality=100, keep_rgb=True, subsampling=0,
                   exif=exif, icc_profile=ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes())
    marker.write_text(str(stem))
    return f"READY {plan['number']}: {stem}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--frames-root', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--numbers', nargs='+', help='For example: 01 04 07')
    parser.add_argument('--jobs', type=int, default=3)
    parser.add_argument('--watch', action='store_true', help='Start encoding as each capture finishes')
    parser.add_argument('--encoder', type=Path, help='Use an already compiled LivePhoto binary')
    args = parser.parse_args()
    spec = json.loads((HERE / 'series.json').read_text())
    plans = [plan for plan in spec['plans'] if not args.numbers or plan['number'] in args.numbers]
    if not plans:
        parser.error('No matching series numbers')
    args.frames_root = args.frames_root.expanduser().resolve()
    args.output = args.output.expanduser().resolve()
    args.output.mkdir(parents=True, exist_ok=True)
    encoder = args.encoder.expanduser().resolve() if args.encoder else HERE / '.build' / 'LivePhoto'
    if not args.encoder:
        encoder.parent.mkdir(exist_ok=True)
        source = HERE / 'LivePhoto.swift'
        if not encoder.exists() or encoder.stat().st_mtime < source.stat().st_mtime:
            subprocess.run(['xcrun', 'swiftc', '-parse-as-library', '-O', str(source), '-o', str(encoder)], check=True)
    with ProcessPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        pending = [pool.submit(encode_plan, plan, spec, args.frames_root, args.output, encoder, args.watch) for plan in plans]
        for future in as_completed(pending):
            print(future.result(), flush=True)


if __name__ == '__main__':
    main()
