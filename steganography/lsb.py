from PIL import Image
from .base_steganography import BaseSteganography

END_OF_MESSAGE_DELIMITER = "::EOF::"

class LSBSteganography(BaseSteganography):
    """Implements LSB steganography for PNG and BMP images."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return "" # Incomplete byte
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        try:
            image = Image.open(input_path).convert('RGB')
        except FileNotFoundError:
            raise FileNotFoundError(f"Input file not found: {input_path}")

        binary_payload = self._text_to_binary(payload + END_OF_MESSAGE_DELIMITER)
        
        if len(binary_payload) > image.width * image.height * 3:
            raise ValueError("Payload is too large for the image.")
        
        data_index = 0
        pixels = list(image.getdata())
        new_pixels = []

        for pixel in pixels:
            new_pixel = list(pixel)
            for i in range(3): # R, G, B channels
                if data_index < len(binary_payload):
                    # Modify the least significant bit (LSB)
                    new_pixel[i] = (pixel[i] & ~1) | int(binary_payload[data_index])
                    data_index += 1
            new_pixels.append(tuple(new_pixel))
        
        new_image = Image.new('RGB', image.size)
        new_image.putdata(new_pixels)
        new_image.save(output_path, 'PNG')

    def unhide(self, input_path: str) -> str | None:
        try:
            image = Image.open(input_path).convert('RGB')
        except FileNotFoundError:
            return None

        binary_data = ""
        delimiter_binary = self._text_to_binary(END_OF_MESSAGE_DELIMITER)
        
        pixels = image.getdata()
        for pixel in pixels:
            for color_val in pixel:
                binary_data += str(color_val & 1)
                
                # OPTIMIZED: Check if the end of the string matches the delimiter
                # This is much faster than searching the whole string every time.
                if binary_data.endswith(delimiter_binary):
                    payload_binary = binary_data.split(delimiter_binary)[0]
                    return self._binary_to_text(payload_binary)
        return None