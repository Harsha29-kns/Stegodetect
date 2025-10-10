from .base_steganography import BaseSteganography
from PIL import Image
import numpy as np
import random

class RandomizedLSBSteganography(BaseSteganography):
    """Implements Randomized LSB steganography."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return ""
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        image = Image.open(input_path).convert('RGB')
        pixels = np.array(image)
        
        payload += "::EOF::"
        binary_payload = self._text_to_binary(payload)
        
        # Use a password to seed the random number generator
        key = "a_secret_key" # In a real app, this should come from the user
        random.seed(key)
        
        indices = list(range(pixels.size))
        random.shuffle(indices)
        
        if len(binary_payload) > len(indices):
            raise ValueError("Payload too large for this image.")
            
        for i, bit in enumerate(binary_payload):
            idx = indices[i]
            row, col, chan = np.unravel_index(idx, pixels.shape)
            pixels[row, col, chan] = (pixels[row, col, chan] & ~1) | int(bit)

        Image.fromarray(pixels).save(output_path, 'PNG')

    def unhide(self, input_path: str) -> str | None:
        try:
            image = Image.open(input_path).convert('RGB')
            pixels = np.array(image)
            
            key = "a_secret_key"
            random.seed(key)
            
            indices = list(range(pixels.size))
            random.shuffle(indices)

            binary_data = ""
            delimiter_binary = self._text_to_binary("::EOF::")

            for idx in indices:
                row, col, chan = np.unravel_index(idx, pixels.shape)
                binary_data += str(pixels[row, col, chan] & 1)
                
                if binary_data.endswith(delimiter_binary):
                    payload_binary = binary_data.split(delimiter_binary)[0]
                    return self._binary_to_text(payload_binary)
        except Exception:
            return None
        return None