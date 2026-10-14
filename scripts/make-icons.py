"""Generate the Prizebond-Tracker Pakistan logo SVGs and every app icon PNG from one design.

Usage: python3 -I scripts/make-icons.py   (needs rsvg-convert from Homebrew librsvg)
The same shapes are drawn in-app by components/Logo.tsx; keep them in sync.
"""
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "images")

# Bond ticket centred on (0,0): 640x420, rounded corners, a notch on each side.
TICKET = ("M -272,-210 H 272 A 48 48 0 0 1 320,-162 V -56 A 56 56 0 0 0 320,56 V 162 "
          "A 48 48 0 0 1 272,210 H -272 A 48 48 0 0 1 -320,162 V 56 A 56 56 0 0 0 -320,-56 "
          "V -162 A 48 48 0 0 1 -272,-210 Z")
CHECK = "M -125,5 L -35,95 L 150,-95"


def sparkle(x, y, r, opacity=1):
    k = r * 0.22
    return (f'<path d="M {x},{y - r} Q {x + k},{y - k} {x + r},{y} Q {x + k},{y + k} {x},{y + r} '
            f'Q {x - k},{y + k} {x - r},{y} Q {x - k},{y - k} {x},{y - r} Z" '
            f'fill="#FFFFFF" opacity="{opacity}"/>')


DEFS = """
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#12A06F"/><stop offset="1" stop-color="#044A35"/>
  </linearGradient>
  <radialGradient id="glow" cx="0.3" cy="0.2" r="0.8">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.18"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FCE38A"/><stop offset="0.55" stop-color="#E8B730"/><stop offset="1" stop-color="#B98510"/>
  </linearGradient>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="18"/>
  </filter>"""


def mark(scale=1.0, cx=512, cy=530):
    """Ticket + check + sparkles, drawn around (cx, cy) on a 1024 canvas."""
    return f"""
  <g transform="translate({cx} {cy}) scale({scale})">
    <g transform="rotate(-12)">
      <path d="{TICKET}" fill="#00261A" opacity="0.35" transform="translate(0 26)" filter="url(#shadow)"/>
      <path d="{TICKET}" fill="url(#gold)"/>
      <rect x="-248" y="-150" width="496" height="300" rx="26" fill="none" stroke="#9A6E08"
            stroke-width="8" stroke-dasharray="22 16" opacity="0.55"/>
      <path d="{CHECK}" fill="none" stroke="#065F43" stroke-width="72" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    {sparkle(300, -300, 78)}
    {sparkle(-330, 270, 40, 0.75)}
  </g>"""


def svg(body, defs=DEFS):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>{defs}</defs>{body}</svg>'


FULL = svg(f"""
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect width="1024" height="1024" fill="url(#glow)"/>{mark(0.95)}""")

ROUNDED = svg(f"""
  <rect width="1024" height="1024" rx="230" fill="url(#bg)"/>
  <rect width="1024" height="1024" rx="230" fill="url(#glow)"/>{mark(0.95)}""")

BACKGROUND = svg("""
  <rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#glow)"/>""")

# Android adaptive icons keep only the centre ~66%, so the mark is drawn smaller.
FOREGROUND = svg(mark(0.62, 512, 520))
SPLASH = svg(mark(0.9, 512, 520))

MONO = svg(f"""
  <mask id="cut"><g transform="translate(512 520) scale(0.62) rotate(-12)">
    <path d="{TICKET}" fill="#FFF"/>
    <path d="{CHECK}" fill="none" stroke="#000" stroke-width="72" stroke-linecap="round" stroke-linejoin="round"/>
  </g></mask>
  <rect width="1024" height="1024" fill="#FFFFFF" mask="url(#cut)"/>""", defs="")


def render(svg_text, name, size):
    out = os.path.join(IMG, name)
    subprocess.run(["rsvg-convert", "-w", str(size), "-h", str(size), "-o", out],
                   input=svg_text.encode(), check=True)
    print("wrote", name, size)


if __name__ == "__main__":
    with open(os.path.join(IMG, "logo.svg"), "w") as f:
        f.write(ROUNDED)
    render(FULL, "icon.png", 1024)                  # iOS rounds the corners itself
    render(ROUNDED, "logo.png", 1024)
    render(ROUNDED, "favicon.png", 48)
    render(SPLASH, "splash-icon.png", 1024)
    render(FOREGROUND, "android-icon-foreground.png", 512)
    render(BACKGROUND, "android-icon-background.png", 512)
    render(MONO, "android-icon-monochrome.png", 432)
