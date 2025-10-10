import wave
from .base_steganography import BaseSteganography

END_OF_MESSAGE_DELIMITER = "::EOF::"

class AudioLSBSteganography(BaseSteganography):
    """Implements LSB steganography for WAV audio files."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return "" # Incomplete byte
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        try:
            with wave.open(input_path, 'rb') as audio_file:
                frames = bytearray(audio_file.readframes(audio_file.getnframes()))
                params = audio_file.getparams()
        except wave.Error as e:
            raise IOError(f"Could not read WAV file: {e}")

        binary_payload = self._text_to_binary(payload + END_OF_MESSAGE_DELIMITER)
        
        if len(binary_payload) > len(frames):
            raise ValueError("Payload is too large for the audio file.")

        for i, bit in enumerate(binary_payload):
            frames[i] = (frames[i] & 254) | int(bit) # Modify the LSB

        with wave.open(output_path, 'wb') as new_audio_file:
            new_audio_file.setparams(params)
            new_audio_file.writeframes(bytes(frames))

    def unhide(self, input_path: str) -> str | None:
        try:
            with wave.open(input_path, 'rb') as audio_file:
                frames = audio_file.readframes(audio_file.getnframes())
        except (wave.Error, FileNotFoundError):
            return None

        binary_data = ""
        delimiter_binary = self._text_to_binary(END_OF_MESSAGE_DELIMITER)
        
        for byte in frames:
            binary_data += str(byte & 1)

            # OPTIMIZED: Check if the end of the string matches the delimiter
            if binary_data.endswith(delimiter_binary):
                payload_binary = binary_data.split(delimiter_binary)[0]
                return self._binary_to_text(payload_binary)
        
        return None