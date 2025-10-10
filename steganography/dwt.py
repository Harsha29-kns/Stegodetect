from .base_steganography import BaseSteganography
from PIL import Image
import numpy as np
import pywt # PyWavelets

class DWTSteganography(BaseSteganography):
    """Implements DWT-based steganography."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return "" # Incomplete byte
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        image = Image.open(input_path).convert('RGB')
        pixels = np.array(image)
        
        payload += "::EOF::"
        binary_payload = self._text_to_binary(payload)
        payload_len = len(binary_payload)
        
        # Apply DWT on each channel
        coeffs_r = pywt.dwt2(pixels[:,:,0], 'haar')
        coeffs_g = pywt.dwt2(pixels[:,:,1], 'haar')
        coeffs_b = pywt.dwt2(pixels[:,:,2], 'haar')
        
        # Embed in the LL sub-band of the Red channel for simplicity
        ll_r = coeffs_r[0]
        flat_ll = ll_r.flatten()
        
        if payload_len > len(flat_ll):
            raise ValueError("Payload too large for this image.")
            
        for i in range(payload_len):
            flat_ll[i] = (int(flat_ll[i]) & ~1) | int(binary_payload[i])
            
        ll_r = flat_ll.reshape(ll_r.shape)
        
        # Reconstruct image
        coeffs_r = (ll_r, coeffs_r[1])
        restored_r = pywt.idwt2(coeffs_r, 'haar')
        
        restored_pixels = np.stack((
            np.clip(restored_r, 0, 255),
            pixels[:,:,1],
            pixels[:,:,2]
        ), axis=2).astype(np.uint8)
        
        Image.fromarray(restored_pixels).save(output_path, 'PNG')

    def unhide(self, input_path: str) -> str | None:
        try:
            image = Image.open(input_path).convert('RGB')
            pixels = np.array(image)
            
            # DWT on Red channel
            coeffs_r = pywt.dwt2(pixels[:,:,0], 'haar')
            ll_r = coeffs_r[0]
            flat_ll = ll_r.flatten()
            
            binary_data = ""
            for val in flat_ll:
                binary_data += str(int(val) & 1)
                
            delimiter_binary = self._text_to_binary("::EOF::")
            if delimiter_binary in binary_data:
                payload_binary = binary_data.split(delimiter_binary)[0]
                return self._binary_to_text(payload_binary)
                
        except Exception:
            return None
        return None