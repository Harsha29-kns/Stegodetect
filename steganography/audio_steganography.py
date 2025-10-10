import wave
import numpy as np
import librosa
import soundfile as sf
from scipy import signal
from scipy.fft import fft, ifft
from .base_steganography import BaseSteganography
import struct
import random

END_OF_MESSAGE_DELIMITER = "::EOF::"

class AudioLSBSteganography(BaseSteganography):
    """Enhanced LSB steganography for audio files with multiple formats support."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return ""
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        """Hide data in audio using LSB method."""
        try:
            # Load audio file
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=False)
            if len(audio_data.shape) == 1:
                audio_data = audio_data.reshape(1, -1)
            
            # Convert to 16-bit integer
            audio_data = (audio_data * 32767).astype(np.int16)
            
            binary_payload = self._text_to_binary(payload + END_OF_MESSAGE_DELIMITER)
            
            # Flatten audio data
            flat_audio = audio_data.flatten()
            
            if len(binary_payload) > len(flat_audio):
                raise ValueError("Payload is too large for the audio file.")
            
            # Hide data in LSB
            for i, bit in enumerate(binary_payload):
                flat_audio[i] = (flat_audio[i] & 0xFFFE) | int(bit)
            
            # Reshape back to original shape
            audio_data = flat_audio.reshape(audio_data.shape)
            
            # Save as WAV file
            sf.write(output_path, audio_data.T / 32767.0, sample_rate, subtype='PCM_16')
            
        except Exception as e:
            raise IOError(f"Could not process audio file: {e}")

    def unhide(self, input_path: str) -> str | None:
        """Extract hidden data from audio using LSB method."""
        try:
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=False)
            if len(audio_data.shape) == 1:
                audio_data = audio_data.reshape(1, -1)
            
            # Convert to 16-bit integer
            audio_data = (audio_data * 32767).astype(np.int16)
            flat_audio = audio_data.flatten()
            
            binary_data = ""
            delimiter_binary = self._text_to_binary(END_OF_MESSAGE_DELIMITER)
            
            for sample in flat_audio:
                binary_data += str(sample & 1)
                
                if binary_data.endswith(delimiter_binary):
                    payload_binary = binary_data.split(delimiter_binary)[0]
                    return self._binary_to_text(payload_binary)
            
            return None
            
        except Exception:
            return None


class PhaseCodingSteganography(BaseSteganography):
    """Phase coding steganography for audio files."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return ""
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        """Hide data using phase coding method."""
        try:
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=True)
            
            binary_payload = self._text_to_binary(payload + END_OF_MESSAGE_DELIMITER)
            
            # Apply FFT
            fft_data = fft(audio_data)
            magnitude = np.abs(fft_data)
            phase = np.angle(fft_data)
            
            # Modify phase to encode data
            for i, bit in enumerate(binary_payload):
                if i < len(phase):
                    if bit == '1':
                        phase[i] = np.pi/2
                    else:
                        phase[i] = -np.pi/2
            
            # Reconstruct signal
            modified_fft = magnitude * np.exp(1j * phase)
            modified_audio = np.real(ifft(modified_fft))
            
            # Save the modified audio
            sf.write(output_path, modified_audio, sample_rate, subtype='PCM_16')
            
        except Exception as e:
            raise IOError(f"Could not process audio file: {e}")

    def unhide(self, input_path: str) -> str | None:
        """Extract hidden data using phase coding method."""
        try:
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=True)
            
            # Apply FFT
            fft_data = fft(audio_data)
            phase = np.angle(fft_data)
            
            binary_data = ""
            delimiter_binary = self._text_to_binary(END_OF_MESSAGE_DELIMITER)
            
            # Extract bits from phase
            for i in range(len(phase)):
                if phase[i] > 0:
                    binary_data += '1'
                else:
                    binary_data += '0'
                
                if binary_data.endswith(delimiter_binary):
                    payload_binary = binary_data.split(delimiter_binary)[0]
                    return self._binary_to_text(payload_binary)
            
            return None
            
        except Exception:
            return None


class EchoHidingSteganography(BaseSteganography):
    """Echo hiding steganography for audio files."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return ""
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        """Hide data using echo hiding method."""
        try:
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=True)
            
            binary_payload = self._text_to_binary(payload + END_OF_MESSAGE_DELIMITER)
            
            # Parameters for echo hiding
            delay = 0.1  # Delay in seconds
            alpha = 0.3  # Echo amplitude
            
            delay_samples = int(delay * sample_rate)
            modified_audio = audio_data.copy()
            
            # Add echo based on binary data
            for i, bit in enumerate(binary_payload):
                if i * delay_samples < len(modified_audio):
                    if bit == '1':
                        # Add positive echo
                        if i * delay_samples + delay_samples < len(modified_audio):
                            modified_audio[i * delay_samples + delay_samples] += alpha * audio_data[i * delay_samples]
                    else:
                        # Add negative echo
                        if i * delay_samples + delay_samples < len(modified_audio):
                            modified_audio[i * delay_samples + delay_samples] -= alpha * audio_data[i * delay_samples]
            
            # Save the modified audio
            sf.write(output_path, modified_audio, sample_rate, subtype='PCM_16')
            
        except Exception as e:
            raise IOError(f"Could not process audio file: {e}")

    def unhide(self, input_path: str) -> str | None:
        """Extract hidden data using echo hiding method."""
        try:
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=True)
            
            # Parameters for echo detection
            delay = 0.1
            delay_samples = int(delay * sample_rate)
            
            binary_data = ""
            delimiter_binary = self._text_to_binary(END_OF_MESSAGE_DELIMITER)
            
            # Detect echo patterns
            for i in range(0, len(audio_data) - delay_samples, delay_samples):
                if i + delay_samples < len(audio_data):
                    # Check for echo presence
                    correlation = np.corrcoef(audio_data[i:i+delay_samples], 
                                            audio_data[i+delay_samples:i+2*delay_samples])[0,1]
                    
                    if correlation > 0.1:  # Positive echo (bit = 1)
                        binary_data += '1'
                    elif correlation < -0.1:  # Negative echo (bit = 0)
                        binary_data += '0'
                    else:
                        binary_data += '0'  # Default to 0 if unclear
                
                if binary_data.endswith(delimiter_binary):
                    payload_binary = binary_data.split(delimiter_binary)[0]
                    return self._binary_to_text(payload_binary)
            
            return None
            
        except Exception:
            return None


class SpreadSpectrumSteganography(BaseSteganography):
    """Spread spectrum steganography for audio files."""

    def _text_to_binary(self, text):
        return ''.join(format(ord(char), '08b') for char in text)

    def _binary_to_text(self, binary_str):
        if len(binary_str) % 8 != 0:
            return ""
        return "".join(chr(int(binary_str[i:i+8], 2)) for i in range(0, len(binary_str), 8))

    def hide(self, input_path: str, payload: str, output_path: str):
        """Hide data using spread spectrum method."""
        try:
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=True)
            
            binary_payload = self._text_to_binary(payload + END_OF_MESSAGE_DELIMITER)
            
            # Generate pseudo-random sequence
            np.random.seed(42)  # Fixed seed for reproducibility
            chip_rate = 1000  # Chips per second
            chips_per_bit = sample_rate // chip_rate
            
            modified_audio = audio_data.copy()
            
            # Spread spectrum encoding
            for i, bit in enumerate(binary_payload):
                start_idx = i * chips_per_bit
                end_idx = min(start_idx + chips_per_bit, len(modified_audio))
                
                if start_idx < len(modified_audio):
                    # Generate pseudo-random sequence
                    prn = np.random.choice([-1, 1], size=end_idx - start_idx)
                    
                    # Modulate with data bit
                    if bit == '1':
                        signal_mod = prn
                    else:
                        signal_mod = -prn
                    
                    # Add to audio with low amplitude
                    alpha = 0.01  # Low amplitude to avoid detection
                    modified_audio[start_idx:end_idx] += alpha * signal_mod
            
            # Save the modified audio
            sf.write(output_path, modified_audio, sample_rate, subtype='PCM_16')
            
        except Exception as e:
            raise IOError(f"Could not process audio file: {e}")

    def unhide(self, input_path: str) -> str | None:
        """Extract hidden data using spread spectrum method."""
        try:
            audio_data, sample_rate = librosa.load(input_path, sr=None, mono=True)
            
            # Parameters for spread spectrum detection
            chip_rate = 1000
            chips_per_bit = sample_rate // chip_rate
            
            binary_data = ""
            delimiter_binary = self._text_to_binary(END_OF_MESSAGE_DELIMITER)
            
            # Generate same pseudo-random sequence
            np.random.seed(42)
            
            # Extract bits
            for i in range(0, len(audio_data), chips_per_bit):
                end_idx = min(i + chips_per_bit, len(audio_data))
                
                if end_idx - i == chips_per_bit:
                    # Generate pseudo-random sequence
                    prn = np.random.choice([-1, 1], size=chips_per_bit)
                    
                    # Correlate with received signal
                    correlation = np.corrcoef(audio_data[i:end_idx], prn)[0,1]
                    
                    if correlation > 0:
                        binary_data += '1'
                    else:
                        binary_data += '0'
                
                if binary_data.endswith(delimiter_binary):
                    payload_binary = binary_data.split(delimiter_binary)[0]
                    return self._binary_to_text(payload_binary)
            
            return None
            
        except Exception:
            return None
