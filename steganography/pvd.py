from PIL import Image
import numpy as np
from .base_steganography import BaseSteganography

END_OF_MESSAGE_DELIMITER = "::EOF::"

def _to_binary(text: str) -> str:
    return ''.join(format(ord(c), '08b') for c in text)

def _from_binary(bits: str) -> str:
    if len(bits) % 8 != 0:
        return ""
    return ''.join(chr(int(bits[i:i+8], 2)) for i in range(0, len(bits), 8))

def _range_capacity(diff: int) -> int:
    # Simple Wu-Tsai style capacity mapping by difference magnitude
    d = abs(diff)
    if d <= 7:
        return 3
    if d <= 15:
        return 3
    if d <= 31:
        return 4
    if d <= 63:
        return 5
    if d <= 127:
        return 6
    return 7

class PVDSteganography(BaseSteganography):
    """Pixel-Value Differencing (PVD) on the Red channel (row-wise adjacent pairs)."""

    def hide(self, input_path: str, payload: str, output_path: str):
        image = Image.open(input_path).convert('RGB')
        arr = np.array(image)
        red = arr[:, :, 0].astype(np.int16)

        bits = _to_binary(payload + END_OF_MESSAGE_DELIMITER)
        bit_idx = 0

        height, width = red.shape
        if width < 2:
            raise ValueError("Image too small for PVD embedding")

        for y in range(height):
            x = 0
            while x < width - 1:
                p = int(red[y, x])
                q = int(red[y, x + 1])
                diff = q - p
                m = _range_capacity(diff)

                if bit_idx >= len(bits):
                    break

                # Take up to m bits (pad with zeros if at end to place delimiter cleanly)
                chunk = bits[bit_idx:bit_idx + m]
                if len(chunk) < m:
                    chunk = chunk + '0' * (m - len(chunk))
                v = int(chunk, 2)

                # New target difference base for range start
                # Compute range start r_s and end r_e for current capacity m
                # Derive r_s by inverse mapping (coarse):
                if m == 3:
                    r_s = 0
                elif m == 4:
                    r_s = 16
                elif m == 5:
                    r_s = 32
                elif m == 6:
                    r_s = 64
                else:
                    r_s = 128

                new_diff = r_s + v
                if diff < 0:
                    new_diff = -new_diff

                # Adjust p and q to realize new_diff while minimizing distortion
                avg = (p + q) // 2
                p_new = int(np.clip(avg - new_diff // 2, 0, 255))
                q_new = int(np.clip(p_new + new_diff, 0, 255))

                # If clipping altered difference too much, fallback to direct tweak
                if abs((q_new - p_new) - new_diff) > 1:
                    q_new = int(np.clip(p_new + new_diff, 0, 255))

                red[y, x] = p_new
                red[y, x + 1] = q_new

                bit_idx += m
                x += 2
            if bit_idx >= len(bits):
                break

        if bit_idx < len(bits):
            raise ValueError("Payload too large for this image using PVD")

        out = arr.copy()
        out[:, :, 0] = red.astype(np.uint8)
        Image.fromarray(out, 'RGB').save(output_path, 'PNG')

    def unhide(self, input_path: str) -> str | None:
        try:
            image = Image.open(input_path).convert('RGB')
        except FileNotFoundError:
            return None
        arr = np.array(image)
        red = arr[:, :, 0].astype(np.int16)

        bits = []
        height, width = red.shape
        if width < 2:
            return None

        for y in range(height):
            x = 0
            while x < width - 1:
                p = int(red[y, x])
                q = int(red[y, x + 1])
                diff = q - p
                sign = 1 if diff >= 0 else -1
                d = abs(diff)

                m = _range_capacity(diff)
                # Reconstruct v as offset from range start
                if m == 3:
                    r_s = 0
                elif m == 4:
                    r_s = 16
                elif m == 5:
                    r_s = 32
                elif m == 6:
                    r_s = 64
                else:
                    r_s = 128

                v = max(0, d - r_s)
                v = min((1 << m) - 1, v)
                chunk = format(v, f'0{m}b')
                bits.append(chunk)

                candidate = ''.join(bits)
                delim_bin = _to_binary(END_OF_MESSAGE_DELIMITER)
                if candidate.endswith(delim_bin):
                    payload_bits = candidate[:-len(delim_bin)]
                    return _from_binary(payload_bits)
                x += 2

        return None