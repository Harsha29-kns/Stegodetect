# Steganography Toolkit

A comprehensive web application for creating, decoding and analyzing steganographic content in images and audio. This tool supports multiple steganography algorithms, encryption options, and advanced forensic analysis capabilities.

## Features

### Embedding
- **Image Steganography**: LSB, DCT, DWT, F5, OutGuess, PVD, Adaptive LSB
- **Audio Steganography**: LSB, Echo hiding, Phase coding, Spread spectrum, DCT, Parity method
- **Encryption**: AES-256-GCM, ChaCha20-Poly1305, RSA-OAEP, Hybrid encryption
- **Visual Preview**: Real-time preview of embedded content with visual differences

### Extraction
- **Password-based**: Single password extraction with clear success/failure feedback
- **Wordlist Support**: Batch password attempts with comprehensive result reporting
- **Auto-detection**: Automatic algorithm detection and parameter estimation
- **Forensic Analysis**: Detailed evidence collection and reporting

### Analysis & Detection
- **Multi-algorithm Detection**: Chi-square tests, RS analysis, entropy measurement
- **Forensic Visualizations**: LSB heatmaps, entropy maps, spectrograms, phase plots
- **Statistical Analysis**: DCT coefficient analysis, histogram comparison, anomaly detection
- **Confidence Scoring**: Algorithm likelihood ranking with supporting evidence

### Security & Compliance
- **File Quarantine**: Automatic cleanup of uploaded files after 24 hours
- **Rate Limiting**: Protection against abuse and unauthorized access
- **Audit Logging**: Complete activity tracking for forensic compliance
- **Security Warnings**: Clear notices about authorized use only

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd steganography-toolkit
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Production Deployment

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Start the production server**
   ```bash
   npm start
   ```

## Usage

### Embedding Messages

1. **Navigate to Embed Pages**
   - `/embed/image` - Embed messages in images
   - `/embed/audio` - Embed messages in audio files

2. **Upload Source File**
   - Drag and drop or click to upload
   - Supported formats: PNG, JPG, BMP, TIFF, WAV, MP3, FLAC, AAC

3. **Configure Settings**
   - Enter secret message
   - Choose steganography algorithm
   - Set encryption options (optional)
   - Adjust algorithm parameters

4. **Embed and Download**
   - Click "Embed Message" to process
   - Download the stego file
   - View embedding metadata and statistics

### Extracting Messages

1. **Navigate to Extract Pages**
   - `/extract/image` - Extract from images
   - `/extract/audio` - Extract from audio files

2. **Upload Stego File**
   - Upload the file containing hidden content

3. **Choose Extraction Method**
   - **Single Password**: Enter known password
   - **Wordlist**: Upload or enter list of potential passwords

4. **View Results**
   - **Success**: "Password accepted — message extracted."
   - **Wrong Password**: "Wrong password. Extraction failed. Try again or use wordlist."
   - **Wordlist Exhausted with Payload**: "Password not found in wordlist, but analysis indicates a hidden payload exists in this file."
   - **No Payload**: "No hidden payload detected with provided wordlist and current detection methods."

### Forensic Analysis

1. **Navigate to Analysis**
   - `/analyze` - Detect steganography in files
   - `/forensic` - Advanced forensic tools and visualizations

2. **Upload File for Analysis**
   - Upload suspect file for analysis

3. **Review Results**
   - Algorithm likelihood scores
   - Forensic evidence and visualizations
   - Statistical analysis results
   - Export detailed reports

## API Endpoints

### Image Steganography
- `POST /api/embed/image` - Embed message in image
- `POST /api/extract/image` - Extract message from image

### Audio Steganography
- `POST /api/embed/audio` - Embed message in audio
- `POST /api/extract/audio` - Extract message from audio

### Analysis & Detection
- `POST /api/analyze` - Analyze file for steganography
- `POST /api/forensic/visualize` - Generate forensic visualizations
- `POST /api/forensic/report` - Generate forensic reports

## Supported Algorithms

### Image Steganography
- **LSB (Least Significant Bit)**: Single-bit and multi-bit embedding
- **LSB Matching**: ±1 embedding for improved security
- **DCT (Discrete Cosine Transform)**: JPEG coefficient manipulation
- **DWT (Discrete Wavelet Transform)**: Wavelet domain embedding
- **F5 Algorithm**: Matrix encoding for JPEG
- **OutGuess**: Pseudorandom payload placement
- **Pixel Value Differencing (PVD)**: Difference-based embedding
- **Adaptive LSB**: Edge-based embedding

### Audio Steganography
- **LSB Audio**: Per-sample LSB embedding
- **LSB Matching**: Audio-specific ±1 embedding
- **Echo Hiding**: Deliberate echo encoding
- **Phase Coding**: Phase shift encoding
- **Spread Spectrum**: Direct-sequence spread spectrum
- **DCT/MDCT**: Frequency domain embedding
- **Parity Method**: Sample pair analysis
- **MIDI Events**: Symbolic music embedding

### Encryption Algorithms
- **AES-256-GCM**: Authenticated encryption
- **ChaCha20-Poly1305**: Modern stream cipher
- **AES-CTR + HMAC**: Counter mode with authentication
- **RSA-OAEP**: Public key encryption
- **Hybrid**: RSA + AES combination

## Security Considerations

### Authorized Use Only
This tool is designed for educational purposes and authorized forensic analysis. Users must:
- Have proper authorization before using steganography techniques
- Comply with applicable laws and regulations
- Not use for malicious purposes

### Data Protection
- All uploaded files are automatically deleted after 24 hours
- No permanent storage of user data
- Complete audit logging of all activities
- Rate limiting to prevent abuse

### Forensic Compliance
- Chain of custody logging
- Timestamp verification
- Hash verification for evidence integrity
- Exportable reports for legal proceedings

## Development

### Project Structure
```
steganography-toolkit/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Main application pages
│   │   └── App.js         # Main application component
├── server/                # Node.js backend
│   ├── modules/          # Core steganography modules
│   │   ├── imageStego.js  # Image steganography
│   │   ├── audioStego.js  # Audio steganography
│   │   ├── encryption.js  # Encryption/decryption
│   │   ├── detection.js   # Detection algorithms
│   │   └── forensic.js    # Forensic tools
│   └── index.js          # Express server
└── package.json          # Dependencies and scripts
```

### Adding New Algorithms

1. **Implement Algorithm**
   - Add to appropriate module (imageStego.js or audioStego.js)
   - Implement embed() and extract() methods
   - Add to algorithms object

2. **Update Detection**
   - Add detection method to detection.js
   - Implement algorithm-specific detection logic
   - Update confidence scoring

3. **Update UI**
   - Add algorithm option to select dropdowns
   - Update algorithm descriptions
   - Add any algorithm-specific parameters

### Testing

Run the test suite:
```bash
npm test
```

Run with coverage:
```bash
npm run test:coverage
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Disclaimer

This tool is for educational and authorized forensic use only. Users are responsible for complying with applicable laws and regulations. The authors are not responsible for any misuse of this software.


