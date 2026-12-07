"""Encode screenshots produced by Record-Settings-Demos.mjs (requires Pillow)."""

import sys
from io import BytesIO
from pathlib import Path

from PIL import Image

source, target = map(Path, sys.argv[1:3])
frame_duration = int(sys.argv[3]) if len(sys.argv) > 3 else 125
files = sorted(source.glob("*.png"))
if not files:
    raise SystemExit("No recorded frames")
frames = []
durations = []
previous = None
for file in files:
    data = file.read_bytes()
    if data == previous:
        durations[-1] += frame_duration
        continue
    previous = data
    with Image.open(BytesIO(data)) as image:
        frames.append(
            image.convert("RGB").quantize(colors=256, dither=Image.Dither.NONE)
        )
        durations.append(frame_duration)
frames[0].save(
    target,
    save_all=True,
    append_images=frames[1:],
    duration=durations,
    loop=0,
    optimize=True,
    disposal=2,
)
with Image.open(target) as image:
    for frame in range(image.n_frames):
        image.seek(frame)
        image.load()
    print(f"{target.name}: {image.n_frames} frames, {target.stat().st_size} bytes")
