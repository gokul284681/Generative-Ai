import os
import subprocess

import imageio_ffmpeg

ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
src = r"C:\Users\Admin\.gemini\antigravity-ide\brain\63efff3b-f71b-4652-a0fe-cd75991e60fd\insureiq_full_walkthrough_1792495972466.webp"
dest = r"c:\Users\Admin\Desktop\Insurance IQ Agent\artifacts\stakeholder_demo\insureiq_walkthrough.mp4"

print(f"Source file exists: {os.path.exists(src)}")
if os.path.exists(src):
    print(f"Source file size: {os.path.getsize(src):,} bytes")

cmd = [
    ffmpeg_exe,
    "-y",
    "-i", src,
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    dest
]

print("Executing conversion command...")
res = subprocess.run(cmd, capture_output=True, text=True)
if res.returncode == 0:
    print(f"SUCCESS: MP4 created at {dest}")
    print(f"MP4 File size: {os.path.getsize(dest):,} bytes")
else:
    print(f"Conversion failed with return code {res.returncode}")
    print("Stderr output:")
    print(res.stderr[:1000])
