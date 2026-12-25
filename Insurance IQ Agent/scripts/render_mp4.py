import os
import subprocess

import imageio_ffmpeg
from PIL import Image, ImageSequence

ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()

# Sources: 10-screen UI/UX verification + Token Observability view
src_ui = r"C:\Users\Admin\.gemini\antigravity-ide\brain\63efff3b-f71b-4652-a0fe-cd75991e60fd\insureiq_ui_ux_9plus_verification_1792488306709.webp"
src_tokens = r"C:\Users\Admin\.gemini\antigravity-ide\brain\63efff3b-f71b-4652-a0fe-cd75991e60fd\token_observability_demo_1792491163916.webp"

dest = r"c:\Users\Admin\Desktop\Insurance IQ Agent\artifacts\stakeholder_demo\insureiq_full_walkthrough.mp4"

print(f"Loading primary recording: {src_ui}")
im_ui = Image.open(src_ui)
target_width = 1366
target_height = 706  # even dimension

print(f"Target video resolution: {target_width}x{target_height}")

cmd = [
    ffmpeg_exe, "-y",
    "-f", "rawvideo",
    "-vcodec", "rawvideo",
    "-s", f"{target_width}x{target_height}",
    "-pix_fmt", "rgb24",
    "-r", "12",  # 12 fps provides smooth, readable playback
    "-i", "-",
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "22",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    dest
]

proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

total_frames = 0

print(f"Feeding {im_ui.n_frames} frames from primary UI/UX walkthrough...")
for frame in ImageSequence.Iterator(im_ui):
    rgb_frame = frame.convert("RGB").resize((target_width, target_height), Image.Resampling.LANCZOS)
    proc.stdin.write(rgb_frame.tobytes())
    total_frames += 1
    if total_frames % 100 == 0:
        print(f"Rendered {total_frames} frames...")

if os.path.exists(src_tokens):
    print(f"Loading and appending Token Observability recording: {src_tokens}")
    im_tokens = Image.open(src_tokens)
    print(f"Feeding {im_tokens.n_frames} frames from Token Observability recording...")
    for frame in ImageSequence.Iterator(im_tokens):
        rgb_frame = frame.convert("RGB").resize((target_width, target_height), Image.Resampling.LANCZOS)
        proc.stdin.write(rgb_frame.tobytes())
        total_frames += 1
        if total_frames % 100 == 0:
            print(f"Rendered {total_frames} frames...")

proc.stdin.close()
_, stderr = proc.communicate()

print(f"FFmpeg exit code: {proc.returncode}")
if proc.returncode == 0 and os.path.exists(dest):
    size_mb = os.path.getsize(dest) / (1024 * 1024)
    print(f"SUCCESS: Rendered complete MP4 walkthrough ({total_frames} frames) to:")
    print(f"-> {dest} ({size_mb:.2f} MB)")
else:
    print("FFmpeg error output:")
    print(stderr.decode("utf-8", errors="replace")[-1000:])
