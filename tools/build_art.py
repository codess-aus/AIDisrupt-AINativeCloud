"""Convert the PNG artwork in assets/ into web-ready WebP files.

Art crops remove the baked-in slide text on the left of each illustrated hero,
so the HTML title can sit on top without two competing headlines.
Every image is exported at a desktop width and a ~800px mobile width.
"""
from pathlib import Path
from PIL import Image

SRC = Path("assets")
OUT = Path("site_src/img")

# name -> (source file, left crop as a fraction of width). The crop point sits just
# past the baked-in text column, measured by eye from each illustration.
ART = {
    "hero-title": ("1-Title.png", 0.50),
    "art-cloud": ("AINativeCloud.png", 0.42),
    "art-secure": ("Secure.png", 0.47),
    "art-resilience": ("Resilience.png", 0.465),
    "art-evaluate": ("Evaluate.png", 0.39),
    "art-change": ("Change.png", 0.41),
    "art-thanks": ("Thank You, Build Smarter Together.png", 0.46),
}


def save(im: Image.Image, path: Path, width: int) -> tuple[int, int]:
    """Resize to `width` (never upscale) and save as WebP. Returns final size."""
    im = im.copy()
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(path, "WEBP", quality=82, method=6)
    return im.size


sizes = {}
for name, (file, left) in ART.items():
    im = Image.open(SRC / file).convert("RGB")
    crop = im.crop((int(im.width * left), 0, im.width, im.height))
    sizes[f"art/{name}"] = save(crop, OUT / "art" / f"{name}.webp", 1600)
    save(crop, OUT / "art" / f"{name}-m.webp", 800)
    # Full uncropped version too, used as the pitch-mode slide for section openers.
    sizes[f"art/{name}-full"] = save(im, OUT / "art" / f"{name}-full.webp", 1600)

# Numbered deck slides keep their text; they appear as captioned figures with full
# HTML equivalents next to them, and as pitch-mode slides.
for png in sorted(SRC.glob("[0-9]*-*.png")):
    stem = png.stem.lower()
    im = Image.open(png).convert("RGB")
    sizes[f"slides/{stem}"] = save(im, OUT / "slides" / f"{stem}.webp", 1600)
    save(im, OUT / "slides" / f"{stem}-m.webp", 800)

for k, (w, h) in sorted(sizes.items()):
    print(f"{k}: {w}x{h}")
