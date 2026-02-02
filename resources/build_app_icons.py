#!/usr/bin/env python3
"""
MWriter App Icon Builder
Generates multi-resolution icons and .icns file for macOS from the source 1024x1024 PNG.
"""

import os
import subprocess
import shutil
from PIL import Image

# Constants
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_ICON = os.path.join(SCRIPT_DIR, "mwriter_icon_notebook_light_v2.png")
ICONSET_DIR = os.path.join(SCRIPT_DIR, "icon.iconset")
OUTPUT_ICNS = os.path.join(SCRIPT_DIR, "icon.icns")

# macOS icon padding - icon content should be ~80% of the total size
# This makes the icon visually consistent with other macOS apps
ICON_CONTENT_RATIO = 0.80  # Icon content takes 80% of the space

# macOS iconset requires these specific sizes
# Format: (filename, size, scale)
ICON_SIZES = [
    ("icon_16x16.png", 16, 1),
    ("icon_16x16@2x.png", 32, 2),      # 16pt @2x
    ("icon_32x32.png", 32, 1),
    ("icon_32x32@2x.png", 64, 2),      # 32pt @2x
    ("icon_64x64.png", 64, 1),
    ("icon_64x64@2x.png", 128, 2),     # 64pt @2x (optional but nice to have)
    ("icon_128x128.png", 128, 1),
    ("icon_128x128@2x.png", 256, 2),   # 128pt @2x
    ("icon_256x256.png", 256, 1),
    ("icon_256x256@2x.png", 512, 2),   # 256pt @2x
    ("icon_512x512.png", 512, 1),
    ("icon_512x512@2x.png", 1024, 2),  # 512pt @2x
]


def add_padding_to_icon(source, target_size):
    """
    Add padding around the icon to match macOS icon guidelines.
    The icon content is scaled to ICON_CONTENT_RATIO of the target size
    and centered on a transparent background.
    """
    # Calculate the size of the actual icon content
    content_size = int(target_size * ICON_CONTENT_RATIO)

    # Resize the source to the content size
    content = source.resize((content_size, content_size), Image.Resampling.LANCZOS)

    # Create a transparent canvas at target size
    canvas = Image.new('RGBA', (target_size, target_size), (0, 0, 0, 0))

    # Calculate position to center the content
    offset = (target_size - content_size) // 2

    # Paste the content onto the canvas
    canvas.paste(content, (offset, offset), content)

    return canvas


def create_iconset():
    """Create the .iconset directory with all required sizes."""
    print(f"Loading source icon: {SOURCE_ICON}")

    if not os.path.exists(SOURCE_ICON):
        raise FileNotFoundError(f"Source icon not found: {SOURCE_ICON}")

    # Load source image
    source = Image.open(SOURCE_ICON)

    if source.size != (1024, 1024):
        print(f"Warning: Source icon is {source.size}, expected (1024, 1024)")

    # Create iconset directory
    if os.path.exists(ICONSET_DIR):
        shutil.rmtree(ICONSET_DIR)
    os.makedirs(ICONSET_DIR)

    print(f"Creating iconset at: {ICONSET_DIR}")
    print(f"Icon content ratio: {ICON_CONTENT_RATIO:.0%} (with {(1-ICON_CONTENT_RATIO)/2:.0%} padding)")
    print("-" * 50)

    for filename, size, scale in ICON_SIZES:
        output_path = os.path.join(ICONSET_DIR, filename)

        # Create icon with proper padding
        padded_icon = add_padding_to_icon(source, size)
        padded_icon.save(output_path, "PNG")

        scale_str = f"@{scale}x" if scale > 1 else ""
        print(f"  Created: {filename} ({size}x{size})")

    print("-" * 50)
    print(f"Iconset created with {len(ICON_SIZES)} images")

    return ICONSET_DIR


def create_icns():
    """Convert the iconset to .icns using macOS iconutil."""
    print(f"\nConverting iconset to .icns...")

    # Remove existing icns file
    if os.path.exists(OUTPUT_ICNS):
        os.remove(OUTPUT_ICNS)

    try:
        result = subprocess.run(
            ["iconutil", "-c", "icns", ICONSET_DIR, "-o", OUTPUT_ICNS],
            capture_output=True,
            text=True,
            check=True
        )
        print(f"Created: {OUTPUT_ICNS}")
        return OUTPUT_ICNS
    except subprocess.CalledProcessError as e:
        print(f"Error running iconutil: {e.stderr}")
        raise
    except FileNotFoundError:
        print("iconutil not found. This script requires macOS.")
        raise


def create_favicon_sizes():
    """Create additional common sizes for other platforms."""
    print("\nCreating additional icon sizes...")

    source = Image.open(SOURCE_ICON)

    # Additional sizes commonly needed
    additional_sizes = [
        ("icon_48x48.png", 48),
        ("icon_72x72.png", 72),
        ("icon_96x96.png", 96),
        ("icon_144x144.png", 144),
        ("icon_192x192.png", 192),
        ("icon_384x384.png", 384),
    ]

    for filename, size in additional_sizes:
        output_path = os.path.join(SCRIPT_DIR, filename)
        resized = source.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(output_path, "PNG")
        print(f"  Created: {filename}")


def copy_main_icon():
    """Create the main icon file with proper padding for Electron."""
    icon_png = os.path.join(SCRIPT_DIR, "icon.png")
    print(f"\nCreating main icon with padding: icon.png")

    source = Image.open(SOURCE_ICON)
    padded_icon = add_padding_to_icon(source, 1024)
    padded_icon.save(icon_png, "PNG")
    print(f"  Created: icon.png (1024x1024 with {(1-ICON_CONTENT_RATIO)/2:.0%} padding)")


def main():
    """Build all app icons."""
    print("=" * 50)
    print("MWriter App Icon Builder")
    print("=" * 50)
    print()

    # Step 1: Create iconset
    create_iconset()

    # Step 2: Create .icns file
    create_icns()

    # Step 3: Copy main icon
    copy_main_icon()

    # Step 4: Optionally create additional sizes (commented out by default)
    # create_favicon_sizes()

    print()
    print("=" * 50)
    print("Build complete!")
    print("=" * 50)
    print()
    print("Generated files:")
    print(f"  - {ICONSET_DIR}/ (iconset folder)")
    print(f"  - {OUTPUT_ICNS} (macOS app icon)")
    print(f"  - {os.path.join(SCRIPT_DIR, 'icon.png')} (main icon)")
    print()
    print("Electron will automatically use icon.icns on macOS")
    print("and icon.png on other platforms.")


if __name__ == "__main__":
    main()
