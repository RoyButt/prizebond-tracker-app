"""Synthesizes the "ta-daaa" win fanfare used on the Check tab: assets/sounds/tada.wav.

A short brass "ta" (G major) leads into a long "daaa" (C major) with vibrato, plus a light sparkle.
Generated from scratch, so there are no licensing questions. Usage: python3 -I scripts/make-tada.py
"""
import math
import os
import struct
import wave

RATE = 22050
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "sounds", "tada.wav")

HARMONICS = [1.0, 0.65, 0.45, 0.3, 0.18, 0.1]  # bright, brass-like


def note_freq(name):
    names = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}
    return 440.0 * 2 ** ((names[name[0]] + 12 * (int(name[1:]) - 4)) / 12)


def brass(buf, start, dur, notes, gain, vibrato=False):
    n0, n = int(start * RATE), int(dur * RATE)
    for i in range(n):
        t = i / RATE
        attack = min(1.0, t / 0.02)
        release = min(1.0, (dur - t) / 0.08)
        env = attack * release * (0.75 + 0.25 * math.exp(-t * 6))
        wobble = 1 + (0.006 * math.sin(2 * math.pi * 5.5 * t) * min(1.0, max(0.0, (t - 0.2) / 0.2)) if vibrato else 0)
        s = 0.0
        for name in notes:
            f = note_freq(name) * wobble
            s += sum(a * math.sin(2 * math.pi * f * (k + 1) * t) for k, a in enumerate(HARMONICS))
        buf[n0 + i] += gain * env * s / len(notes)


def bell(buf, start, name, gain):
    n0, f = int(start * RATE), note_freq(name)
    for i in range(int(0.6 * RATE)):
        t = i / RATE
        buf[n0 + i] += gain * math.exp(-t * 7) * (math.sin(2 * math.pi * f * t) + 0.3 * math.sin(2 * math.pi * f * 2.76 * t))


def main():
    total = 1.5
    buf = [0.0] * int(total * RATE + RATE)
    brass(buf, 0.00, 0.13, ["G4", "B4", "D5"], 0.8)            # "ta"
    brass(buf, 0.17, 1.15, ["C5", "E5", "G5", "C6"], 0.9, True)  # "daaa"
    for k, name in enumerate(["C7", "E7", "G7", "C8"]):          # sparkle
        bell(buf, 0.22 + k * 0.07, name, 0.12)
    buf = buf[: int(total * RATE)]
    peak = max(abs(x) for x in buf)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with wave.open(OUT, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(x / peak * 0.85 * 32767)) for x in buf))
    print("wrote", OUT, os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main()
