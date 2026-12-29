#!/usr/bin/env python3
"""Turns the University of Iowa's piano recordings into the ones the site plays.

    python3 -I .claude/skills/system-map/piano-samples.py <folder of .aiff files>

The files are theremin.music.uiowa.edu's Piano.mf.<note>.aiff ("may be
downloaded and used for any projects, without restrictions"), saved as
<note>.aiff: B0, D1, F1, Ab1 and on up in threes to B7, then C8. Each comes
out in src/components/Apps/Computer/grand/ as <MIDI number>.m4a: begun at its
hammer, its hiss taken out, ended where it has died away, and about as loud as
the made-up string of the same note (music.ts). Needs numpy, and a Mac's afconvert.
"""
import pathlib, struct, subprocess, sys, tempfile, wave
import numpy as np

OUT = pathlib.Path(__file__).resolve().parents[3] / 'src/components/Apps/Computer/grand'
STEPS = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
SIZE, HOP, BITS = 2048, 512, 96000


def read(path):
    """An AIFF's samples, a column for each side, and how many there are a second"""
    b, i, data = path.read_bytes(), 12, b''
    while i < len(b) - 8:
        kind, size = b[i:i + 4], struct.unpack('>I', b[i + 4:i + 8])[0]
        if kind == b'COMM':
            sides, _, bits = struct.unpack('>hIh', b[i + 8:i + 16])
            assert bits == 16, f'{path}: {bits} bits'
            power, whole = struct.unpack('>HQ', b[i + 16:i + 26])
            rate = int(whole * 2.0 ** ((power & 0x7fff) - 16446))
        if kind == b'SSND':
            data = b[i + 16:i + 8 + size]
        i += 8 + size + (size & 1)
    return np.frombuffer(data[:len(data) // (2 * sides) * 2 * sides], '>i2').reshape(-1, sides) / 32768, rate


def loudness(x):
    return float(np.sqrt((x ** 2).mean()) + 1e-12)


def clean(side, hiss):
    """Turns down whatever is no louder than the hiss, a pitch at a time"""
    window = np.hanning(SIZE + 1)[:-1]
    padded = np.concatenate([np.zeros(SIZE), side, np.zeros(SIZE * 2)])
    starts = range(0, len(padded) - SIZE, HOP)
    spectra = np.array([np.fft.rfft(padded[s:s + SIZE] * window) for s in starts])
    quiet = np.mean([np.abs(np.fft.rfft(hiss[s:s + SIZE] * window)) ** 2 for s in range(0, len(hiss) - SIZE, HOP)], axis=0)
    keep = np.clip(1 - 4 * quiet / (np.abs(spectra) ** 2 + 1e-20), 0.03, 1)
    # Evened out over time and pitch, or it would twinkle
    for axis, reach in ((0, 5), (1, 3)):
        keep = np.apply_along_axis(lambda k: np.convolve(np.pad(k, reach // 2, 'edge'), np.ones(reach) / reach, 'valid'), axis, keep)
    out, weight = np.zeros(len(padded)), np.zeros(len(padded))
    for s, spectrum in zip(starts, spectra * keep):
        out[s:s + SIZE] += np.fft.irfft(spectrum) * window
        weight[s:s + SIZE] += window ** 2
    return (out / np.maximum(weight, 1e-6))[SIZE:SIZE + len(side)]


def held(x, rate, top=0.95):
    """Presses down only the peaks there is no room for, for as short a time as goes unheard"""
    near = rate // 200
    room = np.minimum(1, top / (np.abs(x).max(axis=1) + 1e-9))
    lowest = np.lib.stride_tricks.sliding_window_view(np.pad(room, near, 'edge'), 2 * near + 1).min(axis=1)
    bell = np.hanning(near + 2)[1:-1]
    smooth = np.convolve(np.pad(lowest, near, 'edge'), bell / bell.sum(), 'same')[near:-near]
    return x * np.minimum(smooth, room)[:, None]


def main(folder):
    OUT.mkdir(exist_ok=True)
    total = 0
    for path in sorted(folder.glob('*.aiff')):
        name = path.stem
        note = 12 * (int(name[-1]) + 1) + STEPS[name[0]] - (name[1] == 'b')
        x, rate = read(path)
        loud = np.abs(x).max(axis=1)
        start = max(0, int(np.argmax(loud > loud.max() * 0.05)) - int(rate * 0.004))
        # The end of a recording is nothing but the room
        hiss = x[-rate:]
        most = np.interp(note, [23, 48, 72, 96, 108], [7, 6, 4.5, 2, 1.2])
        x = x[start:start + int(most * rate) + SIZE]
        x = np.stack([clean(x[:, side], hiss[:, side]) for side in range(x.shape[1])], axis=1)
        first = loudness(x[:rate // 5])
        span, end = rate // 10, len(x)
        for s in range(rate // 2, len(x) - span, span):
            if loudness(x[s:s + span]) < first * 0.004:
                end = s + span
                break
        x = x[:min(end, int(most * rate))]
        fade = int(len(x) * 0.35)
        x[-fade:] *= (np.cos(np.linspace(0, np.pi, fade))[:, None] + 1) / 2
        x[:int(rate * 0.001)] *= np.linspace(0, 1, int(rate * 0.001))[:, None]
        wanted = np.interp(note, [23, 41, 62, 77, 89, 108], [0.24, 0.32, 0.34, 0.3, 0.23, 0.11])
        x = held(x * wanted / first, rate)
        with tempfile.TemporaryDirectory() as temp:
            wav = pathlib.Path(temp) / 'note.wav'
            with wave.open(str(wav), 'wb') as w:
                w.setnchannels(x.shape[1])
                w.setsampwidth(2)
                w.setframerate(rate)
                w.writeframes((x * 32767).round().astype('<i2').tobytes())
            made = OUT / f'{note}.m4a'
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', str(BITS), '-q', '127', str(wav), str(made)], check=True)
        total += made.stat().st_size
        print(f'{name:4}{note:4} {len(x) / rate:4.1f} s  peak {np.abs(x).max():.2f}  level {loudness(x[:rate // 5]):.3f} (wanted {wanted:.3f})  {made.stat().st_size // 1024} KB')
    print(f'{total / 1e6:.2f} MB')


main(pathlib.Path(sys.argv[1]))
