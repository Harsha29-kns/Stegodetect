import os
import json
import zipfile
import zlib
import base64
from flask import Flask, render_template, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from datetime import datetime

# Import custom modules
from security.ciphers import encrypt_message, decrypt_message, SUPPORTED_CIPHERS
from steganography.lsb import LSBSteganography
from steganography.audio_lsb import AudioLSBSteganography # Import the new algorithm
from analysis.chi_square import chi_square_attack

# --- Configuration ---
UPLOAD_FOLDER = 'uploads'
RESULTS_FOLDER = 'results'
WORDLIST_FILE = 'wordlist.txt'
ALLOWED_EXTENSIONS = {'png', 'bmp', 'wav'} # Add 'wav' to allowed extensions

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['RESULTS_FOLDER'] = RESULTS_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024  # 32 MB limit

# Ensure necessary folders exist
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
    'LSB (WAV Audio)': AudioLSBSteganography() # Add the new algorithm
}

# --- Main Routes ---
@app.route('/')
def index():
    return render_template('index.html', 
                           ciphers=SUPPORTED_CIPHERS, 
                           algorithms=SUPPORTED_ALGORITHMS.keys())

# All other routes (/encode, /decode, etc.) remain the same as the previous update.
# The existing logic is already generic enough to handle new algorithms.
# Previous code for /encode, /decode, etc. follows...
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

        # 1. Compress the payload
        compressed_payload = zlib.compress(payload_bytes)

        # 2. Package into a JSON structure for easy decoding
        packaged_data = json.dumps({
            "meta": payload_metadata,
            "data": base64.b64encode(compressed_payload).decode('utf-8')
        })

        # 3. Encrypt the entire package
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
                # Ensure correct file extension for output
                base_filename, _ = os.path.splitext(filename)
                file_ext = 'wav' if 'WAV' in algorithm_name else 'png'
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
        if not file or not allowed_file(file.filename):
            continue
        
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)

        file_report = {'steganalysis': {}, 'findings': None}
        
        # Run steganalysis only on image files
        if filename.lower().endswith(('.png', '.bmp')):
            try:
                p_value = chi_square_attack(filepath)
                suspicion = "High" if p_value < 0.05 else "Low"
                file_report['steganalysis']['chi_square'] = {
                    'p_value': f"{p_value:.4f}", 'suspicion': suspicion,
                    'details': "A p-value < 0.05 suggests non-random pixel values, indicating possible LSB steganography."
                }
            except Exception as e:
                file_report['steganalysis']['chi_square'] = {'error': str(e)}
        else:
            file_report['steganalysis']['chi_square'] = {'p_value': 'N/A', 'suspicion': 'N/A', 'details': 'Chi-Square test is only applicable to images.'}


        for algo_name, stego_algo in SUPPORTED_ALGORITHMS.items():
            try:
                hidden_data = stego_algo.unhide(filepath)
                if not hidden_data: continue
                
                for cipher in SUPPORTED_CIPHERS:
                    for p in passwords:
                        decrypted_package = decrypt_message(hidden_data, p, cipher)
                        if decrypted_package:
                            try:
                                package = json.loads(decrypted_package)
                                compressed_data = base64.b64decode(package['data'])
                                decompressed_data = zlib.decompress(compressed_data)
                                
                                findings = {
                                    'status': 'Success', 'algorithm': algo_name,
                                    'cipher': cipher, 'password': p,
                                    'meta': package['meta']
                                }
                                
                                if package['meta']['type'] == 'text':
                                    findings['data'] = decompressed_data.decode('utf-8')
                                else:
                                    findings['data'] = base64.b64encode(decompressed_data).decode('utf-8')
                                
                                file_report['findings'] = findings
                                break
                            except Exception:
                                continue
                    if file_report['findings']: break
            except Exception:
                continue
            if file_report['findings']: break
        
        if not file_report['findings']:
            file_report['findings'] = {'status': 'Failure', 'message': 'No hidden data found with the provided wordlist.'}

        analysis_report[filename] = file_report
        
    return jsonify(analysis_report)

@app.route('/results/<filename>')
def download_result(filename):
    return send_from_directory(app.config['RESULTS_FOLDER'], filename, as_attachment=True)

if __name__ == '__main__':
    app.run(debug=True)