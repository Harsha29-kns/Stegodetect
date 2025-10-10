from .base_steganography import BaseSteganography
from PIL import Image
import numpy as np

class BitPlaneSteganography(BaseSteganography):
    """Implements Bit Plane Slicing steganography."""
    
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
        
        # Embed in the 4th bit plane (index 3)
        plane_index = 3
        
        if len(binary_payload) > pixels.size:
            raise ValueError("Payload too large for the image.")
            
        for i, bit in enumerate(binary_payload):
            row, col, chan = np.unravel_index(i, pixels.shape)
            pixels[row, col, chan] = (pixels[row, col, chan] & ~(1 << plane_index)) | (int(bit) << plane_index)
            
        Image.fromarray(pixels).save(output_path, 'PNG')
        
    def unhide(self, input_path: str) -> str | None:
        try:
            image = Image.open(input_path).convert('RGB')
            pixels = np.array(image)
            plane_index = 3
            
            binary_data = ""
            for val in pixels.flat:
                binary_data += str((val >> plane_index) & 1)
                
            delimiter_binary = self._text_to_binary("::EOF::")
            if delimiter_binary in binary_data:
                payload_binary = binary_data.split(delimiter_binary)[0]
                return self._binary_to_text(payload_binary)
        except Exception:
            return None
        return None