import os
import json
import zipfile
from flask import Flask, render_template, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from datetime import datetime

# Import custom modules
from security.ciphers import encrypt_message, decrypt_message, SUPPORTED_CIPHERS
from steganography.lsb import LSBSteganography
from analysis.chi_square import chi_square_attack

# --- Configuration ---
UPLOAD_FOLDER = 'uploads'
RESULTS_FOLDER = 'results'
WORDLIST_FILE = 'wordlist.txt'
ALLOWED_EXTENSIONS = {'png', 'bmp'}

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
# This structure makes it easy to add new algorithms like PVD or DCT
SUPPORTED_ALGORITHMS = {
    'LSB': LSBSteganography()
}

# --- Main Routes ---
@app.route('/')
def index():
    return render_template('index.html', 
                           ciphers=SUPPORTED_CIPHERS, 
                           algorithms=SUPPORTED_ALGORITHMS.keys())

@app.route('/encode', methods=['POST'])
def encode():
    files = request.files.getlist('files[]')
    secret_text = request.form.get('secret_text')
    password = request.form.get('password')
    cipher = request.form.get('cipher')
    algorithm_name = request.form.get('algorithm')

    if not all([files, secret_text, password, cipher, algorithm_name]):
        return jsonify({'error': 'Missing required fields.'}), 400
    if cipher not in SUPPORTED_CIPHERS:
        return jsonify({'error': 'Unsupported cipher.'}), 400
    if algorithm_name not in SUPPORTED_ALGORITHMS:
        return jsonify({'error': 'Unsupported algorithm.'}), 400

    stego_algo = SUPPORTED_ALGORITHMS[algorithm_name]
    encrypted_payload = encrypt_message(secret_text, password, cipher)
    
    processed_files = []
    for file in files:
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            in_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(in_path)

            try:
                out_filename = f"stego_{filename}"
                out_path = os.path.join(app.config['RESULTS_FOLDER'], out_filename)
                stego_algo.hide(in_path, encrypted_payload, out_path)
                processed_files.append(out_filename)
            except Exception as e:
                return jsonify({'error': f"Failed to process {filename}: {str(e)}"}), 500

    if not processed_files:
        return jsonify({'error': 'No valid files were processed.'}), 400

    # Zip results if multiple files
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
        
        # 1. Run Steganalysis (Suspicion Score)
        try:
            p_value = chi_square_attack(filepath)
            suspicion = "High" if p_value < 0.05 else "Low"
            file_report['steganalysis']['chi_square'] = {
                'p_value': f"{p_value:.4f}",
                'suspicion': suspicion,
                'details': f"A p-value less than 0.05 suggests the pixel value distribution is not random, indicating possible LSB steganography."
            }
        except Exception as e:
            file_report['steganalysis']['chi_square'] = {'error': str(e)}

        # 2. Run Multi-Algorithm, Multi-Cipher Brute-Force
        for algo_name, stego_algo in SUPPORTED_ALGORITHMS.items():
            try:
                hidden_data = stego_algo.unhide(filepath)
                if not hidden_data:
                    continue
                
                for cipher in SUPPORTED_CIPHERS:
                    for p in passwords:
                        decrypted_text = decrypt_message(hidden_data, p, cipher)
                        if decrypted_text is not None:
                            file_report['findings'] = {
                                'status': 'Success',
                                'algorithm': algo_name,
                                'cipher': cipher,
                                'password': p,
                                'data': decrypted_text
                            }
                            break # Password found for this cipher
                    if file_report['findings']:
                        break # Cipher found
            except Exception:
                continue # Ignore errors and try next algorithm
            if file_report['findings']:
                break # Algorithm found
        
        if not file_report['findings']:
            file_report['findings'] = {'status': 'Failure', 'message': 'No hidden data found with the provided wordlist.'}

        analysis_report[filename] = file_report
        
    return jsonify(analysis_report)

@app.route('/results/<filename>')
def download_result(filename):
    return send_from_directory(app.config['RESULTS_FOLDER'], filename, as_attachment=True)

if __name__ == '__main__':
    app.run(debug=True)