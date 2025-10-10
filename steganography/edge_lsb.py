from .base_steganography import BaseSteganography
from PIL import Image
import numpy as np
from scipy.signal import convolve2d

class EdgeAdaptiveLSBSteganography(BaseSteganography):
    """Implements Edge-Adaptive LSB steganography."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return ""
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        image = Image.open(input_path).convert('L') # Grayscale
        pixels = np.array(image, dtype=np.float32)
        
        # Edge detection using a simple Sobel filter
        sobel_x = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]])
        edges = np.abs(convolve2d(pixels, sobel_x, 'same'))
        
        # Embed in pixels with high edge values
        edge_pixels = np.where(edges > np.mean(edges) + np.std(edges))
        
        payload += "::EOF::"
        binary_payload = self._text_to_binary(payload)
        
        if len(binary_payload) > len(edge_pixels[0]):
            raise ValueError("Payload too large for the edge areas of this image.")
            
        for i, bit in enumerate(binary_payload):
            row, col = edge_pixels[0][i], edge_pixels[1][i]
            pixels[row, col] = (int(pixels[row, col]) & ~1) | int(bit)

        Image.fromarray(pixels.astype(np.uint8)).save(output_path, 'PNG')

    def unhide(self, input_path: str) -> str | None:
        try:
            image = Image.open(input_path).convert('L')
            pixels = np.array(image, dtype=np.float32)

            sobel_x = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]])
            edges = np.abs(convolve2d(pixels, sobel_x, 'same'))
            edge_pixels = np.where(edges > np.mean(edges) + np.std(edges))

            binary_data = ""
            delimiter_binary = self._text_to_binary("::EOF::")

            for i in range(len(edge_pixels[0])):
                row, col = edge_pixels[0][i], edge_pixels[1][i]
                binary_data += str(int(pixels[row, col]) & 1)

                if binary_data.endswith(delimiter_binary):
                    payload_binary = binary_data.split(delimiter_binary)[0]
                    return self._binary_to_text(payload_binary)
        except Exception:
            return None
        return None