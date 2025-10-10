import os
import json
import zipfile
import zlib
import base64
from flask import Flask, render_template, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from datetime import datetime
import io
import numpy as np

# Import custom modules
from security.ciphers import encrypt_message, decrypt_message, SUPPORTED_CIPHERS
from steganography.lsb import LSBSteganography
from steganography.audio_lsb import AudioLSBSteganography
from steganography.pvd import PVDSteganography
from steganography.dct import DCTSteganography
from steganography.dwt import DWTSteganography

from steganography.bit_plane import BitPlaneSteganography
from steganography.random_lsb import RandomizedLSBSteganography
from steganography.edge_lsb import EdgeAdaptiveLSBSteganography
from steganography.audio_steganography import (
    AudioLSBSteganography as NewAudioLSB,
    PhaseCodingSteganography,
    EchoHidingSteganography,
    SpreadSpectrumSteganography
)
from analysis.chi_square import chi_square_attack
from analysis.ai_steganalysis import extract_image_features, ai_suspicion_score
from analysis.audio_steganalysis import detect_audio_steganography

# --- Configuration ---
UPLOAD_FOLDER = 'uploads'
RESULTS_FOLDER = 'results'
WORDLIST_FILE = 'wordlist.txt'
ALLOWED_EXTENSIONS = {'png', 'bmp', 'wav', 'mp3', 'flac', 'jpg', 'jpeg'}

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['RESULTS_FOLDER'] = RESULTS_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULTS_FOLDER, exist_ok=True)

# --- Helper Functions ---
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_passwords():
    try:
        with open(WORDLIST_FILE, 'r', encoding='utf-8', errors='ignore') as f:
            return [line.strip() for line in f if line.strip()]
    except FileNotFoundError:
        return None

# --- Steganography Algorithm Mapping ---
SUPPORTED_ALGORITHMS = {
    'LSB (Image)': LSBSteganography(),
    'PVD (Image)': PVDSteganography(),
    'DCT (Image)': DCTSteganography(),
    'DWT (Image)': DWTSteganography(),
    
    'Bit Plane (Image)': BitPlaneSteganography(),
    'Randomized LSB (Image)': RandomizedLSBSteganography(),
    'Edge-Adaptive LSB (Image)': EdgeAdaptiveLSBSteganography(),
    'LSB (Audio)': NewAudioLSB(),
    'Phase Coding (Audio)': PhaseCodingSteganography(),
    'Echo Hiding (Audio)': EchoHidingSteganography(),
    'Spread Spectrum (Audio)': SpreadSpectrumSteganography(),
}

# --- Main Routes ---
@app.route('/')
def index():
    audio_algorithms = [name for name in SUPPORTED_ALGORITHMS.keys() if 'Audio' in name]
    return render_template('index.html',
                           ciphers=SUPPORTED_CIPHERS,
                           algorithms=list(SUPPORTED_ALGORITHMS.keys()),
                           audio_algorithms=audio_algorithms)

@app.route('/generate_audio')
def generate_audio():
    try:
        # Simple procedural audio generator (sine melody with noise)
        import soundfile as sf
        duration = float(request.args.get('duration', 8))
        tempo = float(request.args.get('tempo', 100))
        sr = 44100
        t = np.linspace(0, duration, int(sr * duration), endpoint=False)
        # Build a simple chord progression influenced by tempo
        base_freq = 220 + (tempo - 100) * 1.5  # shift with tempo
        tones = [base_freq, base_freq * 5/4, base_freq * 3/2]
        audio = sum(0.3 * np.sin(2 * np.pi * f * t) for f in tones)
        # Add gentle amplitude envelope
        env = np.linspace(0.05, 1.0, len(t)) * np.linspace(1.0, 0.1, len(t))
        audio = audio * env
        # Add light noise
        audio += 0.02 * np.random.randn(len(audio))
        # Normalize
        maxv = np.max(np.abs(audio)) or 1.0
        audio = (audio / maxv * 0.9).astype(np.float32)

        buf = io.BytesIO()
        sf.write(buf, audio, sr, format='WAV', subtype='PCM_16')
        buf.seek(0)
        resp = app.response_class(buf.read(), mimetype='audio/wav')
        resp.headers['Content-Disposition'] = 'attachment; filename="generated.wav"'
        return resp
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/encode', methods=['POST'])
def encode():
    files = request.files.getlist('files[]')
    secret_text = request.form.get('secret_text')
    secret_file = request.files.get('secret_file')
    password = request.form.get('password')
    cipher = request.form.get('cipher')
    algorithm_name = request.form.get('algorithm')

    if not files or not password or not cipher or not algorithm_name:
        return jsonify({'error': 'Missing required fields.'}), 400
    if not secret_text and not secret_file:
        return jsonify({'error': 'No secret data provided (either text or file).'}), 400

    try:
        payload_bytes = b''
        payload_metadata = {}
        if secret_file:
            payload_bytes = secret_file.read()
            payload_metadata = {'type': 'file', 'filename': secure_filename(secret_file.filename)}
        else:
            payload_bytes = secret_text.encode('utf-8')
            payload_metadata = {'type': 'text'}

        compressed_payload = zlib.compress(payload_bytes)
        packaged_data = json.dumps({
            "meta": payload_metadata,
            "data": base64.b64encode(compressed_payload).decode('utf-8')
        })
        encrypted_payload = encrypt_message(packaged_data, password, cipher)

    except Exception as e:
        return jsonify({'error': f"Failed to prepare payload: {str(e)}"}), 500

    if algorithm_name not in SUPPORTED_ALGORITHMS:
        return jsonify({'error': 'Unsupported algorithm selected.'}), 400

    stego_algo = SUPPORTED_ALGORITHMS[algorithm_name]
    processed_files = []
    for file in files:
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            in_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(in_path)

            try:
                base_filename, _ = os.path.splitext(filename)
                # Determine output file extension based on algorithm
                if 'Audio' in algorithm_name:
                    file_ext = 'wav'  # Always output as WAV for audio algorithms
                elif 'DCT' in algorithm_name:
                    file_ext = 'jpg' # DCT works on JPEG
                else:
                    file_ext = 'png'  # Images
                
                out_filename = f"stego_{base_filename}.{file_ext}"
                out_path = os.path.join(app.config['RESULTS_FOLDER'], out_filename)
                stego_algo.hide(in_path, encrypted_payload, out_path)
                processed_files.append(out_filename)
            except Exception as e:
                if os.path.exists(in_path):
                    os.remove(in_path)
                return jsonify({'error': f"Failed to process {filename}: {str(e)}"}), 500

    if not processed_files:
        return jsonify({'error': 'No valid files were processed.'}), 400

    if len(processed_files) > 1:
        zip_filename = f"stego_files_{datetime.now().strftime('%Y%m%d%H%M%S')}.zip"
        zip_path = os.path.join(app.config['RESULTS_FOLDER'], zip_filename)
        with zipfile.ZipFile(zip_path, 'w') as zipf:
            for f in processed_files:
                zipf.write(os.path.join(app.config['RESULTS_FOLDER'], f), arcname=f)
        return jsonify({'download_url': f"/results/{zip_filename}"})
    else:
        return jsonify({'download_url': f"/results/{processed_files[0]}"})

@app.route('/decode', methods=['POST'])
def decode():
    files = request.files.getlist('files[]')
    passwords = get_passwords()

    if not files:
        return jsonify({'error': 'No files uploaded.'}), 400
    if passwords is None:
        return jsonify({'error': f"'{WORDLIST_FILE}' not found or is empty."}), 500

    analysis_report = {}

    for file in files:
        if not file:
            continue
        if not allowed_file(file.filename):
            # include a visible error entry for unsupported files
            bad_name = secure_filename(file.filename or 'unknown') or 'unknown'
            analysis_report[bad_name] = {
                'steganalysis': {'chi_square': {'p_value': 'N/A', 'suspicion': 'N/A'}},
                'ai': {'level': 'N/A'},
                'findings': {'status': 'Failure', 'message': 'Unsupported file type. Use PNG, BMP, or WAV.'}
            }
            continue

        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)

        file_report = {'steganalysis': {}, 'ai': {}, 'findings': None}
        suspicion = "N/A" # Default suspicion

        if filename.lower().endswith(('.png', '.bmp', '.jpg', '.jpeg')):
            try:
                p_value = chi_square_attack(filepath)
                suspicion = "High" if p_value < 0.05 else "Low"
                file_report['steganalysis']['chi_square'] = {
                    'p_value': f"{p_value:.4g}", 'suspicion': suspicion,
                    'details': "A p-value < 0.05 suggests non-random pixel values, indicating possible LSB steganography."
                }
                # AI-assisted analysis
                features = extract_image_features(filepath)
                ai_result = ai_suspicion_score(features)
                file_report['ai'] = {
                    'score': ai_result['score'],
                    'level': ai_result['level'],
                    'reasons': ai_result['reasons'],
                    'features': features
                }
            except Exception as e:
                file_report['steganalysis']['chi_square'] = {'error': str(e)}
                file_report['ai'] = {'error': str(e)}
        elif filename.lower().endswith(('.wav', '.mp3', '.flac')):
            try:
                # Audio steganalysis
                audio_analysis = detect_audio_steganography(filepath)
                file_report['steganalysis']['chi_square'] = audio_analysis['chi_square']
                file_report['ai'] = audio_analysis['suspicion']
                file_report['audio_features'] = audio_analysis['features']
                file_report['spectrogram'] = audio_analysis['spectrogram']
            except Exception as e:
                file_report['steganalysis']['chi_square'] = {'error': str(e)}
                file_report['ai'] = {'error': str(e)}
        else:
            file_report['steganalysis']['chi_square'] = {'p_value': 'N/A', 'suspicion': 'N/A', 'details': 'Analysis not supported for this file type.'}
            file_report['ai'] = {'level': 'N/A'}

        # Attempt to find hidden data
        hidden_data_found = False
        for algo_name, stego_algo in SUPPORTED_ALGORITHMS.items():
            try:
                hidden_data = stego_algo.unhide(filepath)
                if not hidden_data: continue

                for cipher in SUPPORTED_CIPHERS:
                    for p in passwords:
                        decrypted_package = decrypt_message(hidden_data, p, cipher)
                        if decrypted_package:
                            package = json.loads(decrypted_package)
                            compressed_data = base64.b64decode(package['data'])
                            decompressed_data = zlib.decompress(compressed_data)
                            
                            findings = {
                                'status': 'Success', 'algorithm': algo_name,
                                'cipher': cipher, 'password': p,
                                'meta': package['meta']
                            }
                            
                            if package['meta']['type'] == 'text':
                                findings['data'] = decompressed_data.decode('utf-8', 'ignore')
                            else:
                                findings['data'] = base64.b64encode(decompressed_data).decode('utf-8')
                            
                            file_report['findings'] = findings
                            hidden_data_found = True
                            break
                    if hidden_data_found: break
            except Exception:
                continue
            if hidden_data_found: break
        
        # INTELLIGENT REPORTING: Generate a smarter message if no data is found
        if not hidden_data_found:
            message = ""
            if suspicion == "Low":
                message = "No hidden data was found. The steganalysis suggests this is a normal, unmodified file."
            elif suspicion == "High":
                message = "No hidden data could be decrypted with the current wordlist, but steganalysis indicates a high probability of a hidden payload. A custom password may have been used."
            else:
                message = "No hidden data was found. This could be a normal file "
            
            file_report['findings'] = {'status': 'Failure', 'message': message}

        analysis_report[filename] = file_report

    # If no entries were processed at all, return a helpful error
    if not analysis_report:
        return jsonify({'error': 'No valid files were processed.'}), 400
    return jsonify(analysis_report)

@app.route('/report', methods=['POST'])
def report():
    """Generate a downloadable HTML report for a single file analysis."""
    try:
        data = request.get_json(force=True)
        filename = data.get('filename')
        report_data = data.get('report')
        if not filename or not report_data:
            return jsonify({'error': 'filename and report payload required'}), 400

        ts = datetime.now().strftime('%Y%m%d_%H%M%S')
        safe_name = secure_filename(os.path.splitext(filename)[0])
        out_name = f"report_{safe_name}_{ts}.html"
        out_path = os.path.join(app.config['RESULTS_FOLDER'], out_name)

        html = _render_report_html(filename, report_data)
        with open(out_path, 'w', encoding='utf-8') as f:
            f.write(html)
        return jsonify({'download_url': f"/results/{out_name}"})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def _render_report_html(filename: str, file_report: dict) -> str:
    findings = file_report.get('findings', {})
    chi = file_report.get('steganalysis', {}).get('chi_square', {})
    ai = file_report.get('ai', {})
    spectrogram = file_report.get('spectrogram', '')

    def esc(x):
        import html
        return html.escape(str(x))

    if 'error' in chi and 'error' not in ai:
        # keep AI section independent if chi failed
        pass

    ai_section = ''
    if 'error' in ai:
        ai_section = f"<p class='text-danger'><strong>AI Analysis Error:</strong> {esc(ai['error'])}</p>"
    elif ai:
        reasons = ''.join(f"<li>{esc(r)}</li>" for r in ai.get('reasons', []))
        features_rows = ''.join(
            f"<tr><td>{esc(k)}</td><td>{esc(v)}</td></tr>" for k, v in (ai.get('features') or {}).items()
        )
        ai_section = f"""
        <h3>AI Steganalysis</h3>
        <p><strong>Score:</strong> {esc(ai.get('score','N/A'))} / 100 &nbsp; <strong>Level:</strong> {esc(ai.get('level','N/A'))}</p>
        <p><strong>Reasons:</strong></p>
        <ul>{reasons or '<li>No dominant reasons</li>'}</ul>
        <details><summary>Feature values</summary>
        <table class='table table-sm table-bordered'><thead><tr><th>Feature</th><th>Value</th></tr></thead><tbody>{features_rows}</tbody></table>
        </details>
        """

    chi_section = ''
    if 'error' in chi:
        chi_section = f"<p class='text-danger'><strong>Chi-Square Test Error:</strong> {esc(chi['error'])}</p>"
    else:
        chi_section = f"""
        <h3>Chi-Square Test</h3>
        <p><strong>P-Value:</strong> {esc(chi.get('p_value','N/A'))} &nbsp; <strong>Suspicion:</strong> {esc(chi.get('suspicion','N/A'))}</p>
        <p class='small text-muted'>{esc(chi.get('details',''))}</p>
        """

    findings_section = ''
    if findings.get('status') == 'Success':
        if findings.get('meta', {}).get('type') == 'text':
            findings_section = f"""
            <h3>Decoding Result</h3>
            <p><strong>Algorithm:</strong> {esc(findings.get('algorithm'))} &nbsp; <strong>Cipher:</strong> {esc(findings.get('cipher'))}</p>
            <p><strong>Password:</strong> {esc(findings.get('password'))}</p>
            <pre class='bg-dark text-white p-2 rounded'>{esc(findings.get('data',''))}</pre>
            """
        else:
            findings_section = f"""
            <h3>Decoding Result</h3>
            <p><strong>Algorithm:</strong> {esc(findings.get('algorithm'))} &nbsp; <strong>Cipher:</strong> {esc(findings.get('cipher'))}</p>
            <p><strong>Password:</strong> {esc(findings.get('password'))}</p>
            <p>Recovered file bytes are available to download in the application UI.</p>
            """
    else:
        findings_section = f"<div class='alert alert-info'>{esc(findings.get('message','No hidden data found.'))}</div>"

    spectrogram_section = ''
    if spectrogram:
        spectrogram_section = f"""
        <h3>Audio Spectrogram</h3>
        <img src="data:image/png;base64,{spectrogram}" class="img-fluid" alt="Audio Spectrogram">
        """

    html = f"""
<!DOCTYPE html>
<html lang='en'>
<head>
  <meta charset='UTF-8' />
  <meta name='viewport' content='width=device-width, initial-scale=1.0' />
  <title>Steganalysis Report - {esc(filename)}</title>
  <link href='https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css' rel='stylesheet'>
  <style> body {{ padding: 20px; }} </style>
  </head>
<body>
  <h1>Steganalysis Report</h1>
  <p class='text-muted'>File: <strong>{esc(filename)}</strong></p>
  <hr/>
  {chi_section}
  <hr/>
  {ai_section}
  <hr/>
  {findings_section}
  <hr/>
  {spectrogram_section}
</body>
</html>
"""
    return html

@app.route('/results/<filename>')
def download_result(filename):
    return send_from_directory(app.config['RESULTS_FOLDER'], filename, as_attachment=True)

if __name__ == '__main__':
    app.run(debug=True)