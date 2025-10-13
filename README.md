# Steganography Toolkit 🕵️‍♂️🔐

A web application for creating, extracting and analyzing steganographic content in images and audio. Supports multiple algorithms, encryption options and forensic analysis tools — built for education and authorized forensic use.

---

## Quick Overview 🚀

- Embed secret messages into images/audio (LSB, DCT, DWT, F5, PVD, Echo hiding, Phase coding, ...).
- Extract messages using password, wordlists or automatic detection.
- Forensic analysis with visualizations (LSB heatmaps, spectrograms, entropy maps) and confidence scoring.
- Encryption support: AES-256-GCM, ChaCha20-Poly1305, RSA-OAEP, Hybrid.

---

## Prerequisites 🧰

- Node.js v16 or higher
- npm (or yarn)
- Git (for cloning)

---

## Step-by-step Setup & Execution 🔧

1. Clone the repository
   ```bash
   git clone https://github.com/Harsha29-kns/Stegodetect
   cd Stegodetect
   ```

2. Install dependencies (root will install both client & server dependencies if configured)
   ```bash
   npm run install-all
   ```

3. Start development servers
   - Start backend (default: 5000)
     ```bash
     npm run dev:server
     ```
   - Start frontend (default: 3000)
     ```bash
     npm run dev:client
     ```
   - Or start both if a combined script exists:
     ```bash
     npm run dev
     ```

4. Open the app
   - Frontend: http://localhost:3000 🌐
   - Backend API: http://localhost:5000 🔁

5. Build for production
   ```bash
   npm run build
   npm start
   ```

---

## Usage — Step-by-step Processes 🧭

Embedding a message in an image (example)
1. Open: /embed/image 🖼️
2. Upload source image (PNG, JPG, BMP, TIFF) ⬆️
3. Enter secret message 🔏
4. Choose algorithm & encryption (optional) ⚙️
5. Configure parameters (bit depth, key, etc.) 🛠️
6. Click "Embed Message" ➡️ Download stego file

Extracting a message from an image
1. Open: /extract/image 🔍
2. Upload suspect image ⬆️
3. Select extraction method:
   - Single password — enter known password 🔑
   - Wordlist — upload wordlist 📚
   - Auto-detect — let the app attempt algorithm/params 🔎
4. View results:
   - Success: message extracted ✅
   - Wrong password: try again or use wordlist ❌
   - No payload detected: review forensic evidence 🧐

Forensic analysis
1. Open: /analyze or /forensic 🧾
2. Upload file for analysis ⬆️
3. Run detection and visualize results (heatmaps, spectrograms, histograms) 📊
4. Export a forensic report for chain-of-custody and court use 🗂️

---

## API Endpoints (server) 🔌

- POST /api/embed/image — Embed message in image
- POST /api/extract/image — Extract message from image
- POST /api/embed/audio — Embed message in audio
- POST /api/extract/audio — Extract message from audio
- POST /api/analyze — Analyze file for steganography
- POST /api/forensic/visualize — Generate forensic visualizations
- POST /api/forensic/report — Generate forensic reports

---

## Project Structure 🗂️

Root layout (high level)
```
steganography-toolkit/
├── client/                 # React frontend
│   ├── src/
│   └── public/
├── server/                 # Node/Express backend
│   ├── modules/            # stego modules: imageStego.js, audioStego.js, encryption.js, detection.js, forensic.js
│   └── index.js
└── package.json
```

---

## Supported Algorithms (high-level) 🧠

Image: LSB, LSB Matching, DCT, DWT, F5, OutGuess, PVD, Adaptive LSB  
Audio: LSB, LSB Matching, Echo Hiding, Phase Coding, Spread Spectrum, DCT/MDCT, Parity Method  
Encryption: AES-256-GCM, ChaCha20-Poly1305, RSA-OAEP, Hybrid

---

## Security & Compliance ⚖️

- Authorized use only — do not use for malicious purposes ❗
- Automatic file quarantine (uploads removed after 24 hours) 🗑️
- Audit logging & rate limiting 📋
- Chain-of-custody, timestamps and hash verification for forensic integrity 🛡️

---

## Testing ✅

Run tests:
```bash
npm test
```

Run with coverage:
```bash
npm run test:coverage
```

---

## Contributing 🤝

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Open a PR with a clear description

---

## Developers & Credits 👥

- [Ch K. N. Sri Harsha](https://github.com/Harsha29-kns/)  
- [M J Bhuvaneshwar Naidu](gitlink)  
- [M Meghana](gitlink)  
- [P Padmaja](gitlink)  

Guided by: Dr. K. Venkatesh

---

## License 📜

This project is licensed under the MIT License. See LICENSE for details.

---

## Disclaimer ⚠️

For educational and authorized forensic use only. Authors are not responsible for misuse. Ensure compliance with local laws and obtain permission before analyzing or embedding content into files you do not own.

---

## Contact 📬

For questions or help, open an issue or contact the maintainers via the repository.


