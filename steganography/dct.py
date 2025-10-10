from .base_steganography import BaseSteganography
from PIL import Image
import numpy as np
import io
from scipy.fftpack import dct, idct

class DCTSteganography(BaseSteganography):
    """Implements DCT-based steganography for JPEG images."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return "" # Incomplete byte
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        image = Image.open(input_path).convert('L') # Convert to grayscale for simplicity
        width, height = image.size
        
        # Add delimiter
        payload += "::EOF::"
        binary_payload = self._text_to_binary(payload)
        payload_len = len(binary_payload)
        
        # Convert image to numpy array and apply DCT
        img_array = np.array(image, dtype=np.float32)
        dct_coeffs = dct(dct(img_array.T, norm='ortho').T, norm='ortho')
        
        # Flatten and embed
        flat_coeffs = dct_coeffs.flatten()
        if payload_len > len(flat_coeffs):
            raise ValueError("Payload too large for this image.")
            
        for i in range(payload_len):
            coeff = int(flat_coeffs[i])
            if binary_payload[i] == '0':
                if coeff % 2 != 0:
                    flat_coeffs[i] -= 1
            else:
                if coeff % 2 == 0:
                    flat_coeffs[i] += 1
                    
        # Reshape and apply inverse DCT
        modified_dct = flat_coeffs.reshape((height, width))
        restored_image_array = idct(idct(modified_dct.T, norm='ortho').T, norm='ortho')
        
        # Clip values and save
        restored_image_array = np.clip(restored_image_array, 0, 255).astype(np.uint8)
        Image.fromarray(restored_image_array).save(output_path, 'JPEG')


    def unhide(self, input_path: str) -> str | None:
        try:
            image = Image.open(input_path).convert('L')
            img_array = np.array(image, dtype=np.float32)
            
            # Apply DCT
            dct_coeffs = dct(dct(img_array.T, norm='ortho').T, norm='ortho')
            flat_coeffs = dct_coeffs.flatten()
            
            binary_data = ""
            for coeff in flat_coeffs:
                if int(coeff) % 2 == 0:
                    binary_data += '0'
                else:
                    binary_data += '1'
                    
            delimiter_binary = self._text_to_binary("::EOF::")
            if delimiter_binary in binary_data:
                payload_binary = binary_data.split(delimiter_binary)[0]
                return self._binary_to_text(payload_binary)
                
        except Exception:
            return None
        return None