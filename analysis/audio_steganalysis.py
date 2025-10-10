import numpy as np
import librosa
import soundfile as sf
from scipy import stats
from scipy.fft import fft
from scipy.signal import welch
import matplotlib.pyplot as plt
import io
import base64

def extract_audio_features(audio_path: str) -> dict:
    """Extract comprehensive audio features for steganalysis."""
    try:
        # Load audio file
        audio_data, sample_rate = librosa.load(audio_path, sr=None, mono=True)
        
        features = {}
        
        # Basic statistical features
        features['mean'] = float(np.mean(audio_data))
        features['std'] = float(np.std(audio_data))
        features['skewness'] = float(stats.skew(audio_data))
        features['kurtosis'] = float(stats.kurtosis(audio_data))
        features['rms'] = float(np.sqrt(np.mean(audio_data**2)))
        features['zero_crossing_rate'] = float(np.mean(librosa.feature.zero_crossing_rate(audio_data)))
        
        # Spectral features
        spectral_centroids = librosa.feature.spectral_centroid(y=audio_data, sr=sample_rate)
        features['spectral_centroid_mean'] = float(np.mean(spectral_centroids))
        features['spectral_centroid_std'] = float(np.std(spectral_centroids))
        
        spectral_rolloff = librosa.feature.spectral_rolloff(y=audio_data, sr=sample_rate)
        features['spectral_rolloff_mean'] = float(np.mean(spectral_rolloff))
        features['spectral_rolloff_std'] = float(np.std(spectral_rolloff))
        
        # MFCC features
        mfccs = librosa.feature.mfcc(y=audio_data, sr=sample_rate, n_mfcc=13)
        for i in range(13):
            features[f'mfcc_{i+1}_mean'] = float(np.mean(mfccs[i]))
            features[f'mfcc_{i+1}_std'] = float(np.std(mfccs[i]))
        
        # Chroma features
        chroma = librosa.feature.chroma_stft(y=audio_data, sr=sample_rate)
        features['chroma_mean'] = float(np.mean(chroma))
        features['chroma_std'] = float(np.std(chroma))
        
        # Tonnetz features
        tonnetz = librosa.feature.tonnetz(y=audio_data, sr=sample_rate)
        features['tonnetz_mean'] = float(np.mean(tonnetz))
        features['tonnetz_std'] = float(np.std(tonnetz))
        
        # Spectral contrast
        spectral_contrast = librosa.feature.spectral_contrast(y=audio_data, sr=sample_rate)
        features['spectral_contrast_mean'] = float(np.mean(spectral_contrast))
        features['spectral_contrast_std'] = float(np.std(spectral_contrast))
        
        # Mel spectrogram features
        mel_spec = librosa.feature.melspectrogram(y=audio_data, sr=sample_rate)
        features['mel_spec_mean'] = float(np.mean(mel_spec))
        features['mel_spec_std'] = float(np.std(mel_spec))
        
        # Power spectral density
        freqs, psd = welch(audio_data, sample_rate, nperseg=1024)
        features['psd_mean'] = float(np.mean(psd))
        features['psd_std'] = float(np.std(psd))
        features['psd_max'] = float(np.max(psd))
        
        # Frequency domain features
        fft_data = fft(audio_data)
        magnitude = np.abs(fft_data)
        features['fft_mean'] = float(np.mean(magnitude))
        features['fft_std'] = float(np.std(magnitude))
        features['fft_max'] = float(np.max(magnitude))
        
        # Phase features
        phase = np.angle(fft_data)
        features['phase_mean'] = float(np.mean(phase))
        features['phase_std'] = float(np.std(phase))
        
        # Energy features
        frame_length = 2048
        hop_length = 512
        energy = librosa.feature.rms(y=audio_data, frame_length=frame_length, hop_length=hop_length)
        features['energy_mean'] = float(np.mean(energy))
        features['energy_std'] = float(np.std(energy))
        
        return features
        
    except Exception as e:
        return {'error': str(e)}

def audio_chi_square_test(audio_path: str) -> dict:
    """Perform chi-square test on audio LSB steganography."""
    try:
        audio_data, sample_rate = librosa.load(audio_path, sr=None, mono=True)
        
        # Convert to 16-bit integer for LSB analysis
        audio_int = (audio_data * 32767).astype(np.int16)
        
        # Extract LSBs
        lsbs = audio_int & 1
        
        # Count occurrences of 0 and 1
        count_0 = np.sum(lsbs == 0)
        count_1 = np.sum(lsbs == 1)
        total = count_0 + count_1
        
        if total == 0:
            return {'p_value': 'N/A', 'suspicion': 'N/A', 'details': 'No data to analyze'}
        
        # Expected frequency (should be 50% for each bit)
        expected = total / 2
        
        # Chi-square test
        chi_square = ((count_0 - expected)**2 + (count_1 - expected)**2) / expected
        p_value = 1 - stats.chi2.cdf(chi_square, df=1)
        
        # Determine suspicion level
        if p_value < 0.05:
            suspicion = "High"
        elif p_value < 0.1:
            suspicion = "Medium"
        else:
            suspicion = "Low"
        
        return {
            'p_value': f"{p_value:.4g}",
            'suspicion': suspicion,
            'details': f"Chi-square test on LSBs. Count 0: {count_0}, Count 1: {count_1}. A p-value < 0.05 suggests non-random LSB distribution."
        }
        
    except Exception as e:
        return {'error': str(e)}

def audio_suspicion_score(features: dict) -> dict:
    """Calculate suspicion score based on audio features."""
    try:
        if 'error' in features:
            return {'error': features['error']}
        
        score = 0
        reasons = []
        
        # Check for anomalies in statistical features
        if features.get('skewness', 0) > 2 or features.get('skewness', 0) < -2:
            score += 15
            reasons.append("Unusual skewness distribution")
        
        if features.get('kurtosis', 0) > 5 or features.get('kurtosis', 0) < -1:
            score += 15
            reasons.append("Abnormal kurtosis (peak/flatness)")
        
        # Check spectral anomalies
        if features.get('spectral_centroid_std', 0) > 1000:
            score += 10
            reasons.append("High spectral centroid variance")
        
        if features.get('spectral_rolloff_std', 0) > 2000:
            score += 10
            reasons.append("High spectral rolloff variance")
        
        # Check MFCC anomalies
        mfcc_vars = [features.get(f'mfcc_{i+1}_std', 0) for i in range(13)]
        if max(mfcc_vars) > 50:
            score += 20
            reasons.append("High MFCC variance detected")
        
        # Check phase anomalies
        if features.get('phase_std', 0) > 2:
            score += 15
            reasons.append("Unusual phase distribution")
        
        # Check energy anomalies
        if features.get('energy_std', 0) > 0.1:
            score += 10
            reasons.append("High energy variance")
        
        # Check PSD anomalies
        if features.get('psd_std', 0) > 1000:
            score += 15
            reasons.append("Abnormal power spectral density")
        
        # Determine suspicion level
        if score >= 60:
            level = "High"
        elif score >= 30:
            level = "Medium"
        else:
            level = "Low"
        
        return {
            'score': min(score, 100),
            'level': level,
            'reasons': reasons[:5],  # Limit to top 5 reasons
            'features': features
        }
        
    except Exception as e:
        return {'error': str(e)}

def generate_audio_spectrogram(audio_path: str) -> str:
    """Generate spectrogram image for audio analysis."""
    try:
        audio_data, sample_rate = librosa.load(audio_path, sr=None, mono=True)
        
        # Create spectrogram
        plt.figure(figsize=(12, 8))
        plt.specgram(audio_data, Fs=sample_rate, cmap='viridis')
        plt.title('Audio Spectrogram')
        plt.xlabel('Time (s)')
        plt.ylabel('Frequency (Hz)')
        plt.colorbar(label='Amplitude')
        
        # Convert to base64 string
        buffer = io.BytesIO()
        plt.savefig(buffer, format='png', dpi=150, bbox_inches='tight')
        buffer.seek(0)
        image_base64 = base64.b64encode(buffer.getvalue()).decode()
        plt.close()
        
        return image_base64
        
    except Exception as e:
        return ""

def detect_audio_steganography(audio_path: str) -> dict:
    """Comprehensive audio steganalysis."""
    try:
        # Extract features
        features = extract_audio_features(audio_path)
        
        # Perform chi-square test
        chi_square_result = audio_chi_square_test(audio_path)
        
        # Calculate suspicion score
        suspicion_result = audio_suspicion_score(features)
        
        # Generate spectrogram
        spectrogram = generate_audio_spectrogram(audio_path)
        
        return {
            'features': features,
            'chi_square': chi_square_result,
            'suspicion': suspicion_result,
            'spectrogram': spectrogram
        }
        
    except Exception as e:
        return {'error': str(e)}
