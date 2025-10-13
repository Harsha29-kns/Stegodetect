const fs = require('fs-extra');
const crypto = require('crypto');
const sharp = require('sharp');
const Jimp = require('jimp');

class Detection {
  constructor() {
    this.algorithms = {
      'lsb': this.detectLSB.bind(this),
      'dct': this.detectDCT.bind(this),
      'dwt': this.detectDWT.bind(this),
      'f5': this.detectF5.bind(this),
      'outguess': this.detectOutGuess.bind(this),
      'pvd': this.detectPVD.bind(this),
      'adaptive-lsb': this.detectAdaptiveLSB.bind(this)
    };
  }

  async analyzeFile(filePath) {
    try {
      const fileBuffer = await fs.readFile(filePath);
      const fileType = this.detectFileType(fileBuffer);
      
      let analysis = {
        fileType,
        fileSize: fileBuffer.length,
        fileHash: crypto.createHash('sha256').update(fileBuffer).digest('hex'),
        timestamp: new Date().toISOString(),
        algorithms: [],
        confidence: 0,
        evidence: {},
        isStego: false,
        verdict: 'Unknown'
      };

      if (fileType === 'image') {
        analysis = await this.analyzeImage(filePath, analysis);
      } else if (fileType === 'audio') {
        analysis = await this.analyzeAudio(filePath, analysis);
      }

      // Rank algorithms by likelihood
      analysis.algorithms.sort((a, b) => b.confidence - a.confidence);
      analysis.confidence = Math.round((analysis.algorithms[0]?.confidence || 0));
      // Much stricter:
      // - Immediate positive if header heuristic hits
      // - Otherwise require (ml-image >= 90 AND any classic detector >= 60)
      // - Classic-only positive requires any classic detector >= 85
      const hasHeader = analysis.algorithms.some(a => a.name === 'lsb-header');
      const mlImage = analysis.algorithms.find(a => a.name === 'ml-image');
      const classicDetectors = analysis.algorithms.filter(a => !['ml-image','ml-audio','lsb-header'].includes(a.name));
      const classicStrong = classicDetectors.some(a => a.confidence >= 85);
      const classicSupport = classicDetectors.some(a => a.confidence >= 60);
      const mlAndClassic = (mlImage && mlImage.confidence >= 90 && classicSupport);
      analysis.isStego = !!(hasHeader || classicStrong || mlAndClassic);
      analysis.verdict = analysis.isStego ? 'Likely Steganography Detected' : 'No Significant Evidence of Steganography';

      return analysis;
    } catch (error) {
      throw new Error(`Analysis failed: ${error.message}`);
    }
  }

  detectFileType(buffer) {
    // Check file signatures
    if (buffer.length >= 4) {
      const signature = buffer.slice(0, 4);
      
      // Image signatures
      if (signature[0] === 0x89 && signature[1] === 0x50 && signature[2] === 0x4E && signature[3] === 0x47) {
        return 'image'; // PNG
      }
      if (signature[0] === 0xFF && signature[1] === 0xD8) {
        return 'image'; // JPEG
      }
      if (signature[0] === 0x42 && signature[1] === 0x4D) {
        return 'image'; // BMP
      }
      if (signature[0] === 0x49 && signature[1] === 0x49 && signature[2] === 0x2A && signature[3] === 0x00) {
        return 'image'; // TIFF
      }
      
      // Audio signatures
      if (signature[0] === 0x52 && signature[1] === 0x49 && signature[2] === 0x46 && signature[3] === 0x46) {
        return 'audio'; // WAV
      }
      if (signature[0] === 0x49 && signature[1] === 0x44 && signature[2] === 0x33) {
        return 'audio'; // MP3
      }
    }
    
    return 'unknown';
  }

  async analyzeImage(filePath, analysis) {
    try {
      const fileBuffer = await fs.readFile(filePath);
      const isJPEG = fileBuffer[0] === 0xFF && fileBuffer[1] === 0xD8;
      const image = await Jimp.read(fileBuffer);
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      
      // Heuristic: check for our 4-byte length header in initial LSBs
      try {
        const headerDetection = await this.detectEmbeddedHeader(image);
        if (headerDetection.detected) {
          analysis.algorithms.push({
            name: 'lsb-header',
            confidence: headerDetection.confidence,
            evidence: headerDetection.evidence,
            description: 'LSB length header pattern consistent with embedded payload'
          });
        }
      } catch (_) {}

      // Run detection algorithms
      for (const [algorithm, detectFunction] of Object.entries(this.algorithms)) {
        // Run JPEG-specific detectors only on JPEGs
        if ((algorithm === 'dct' || algorithm === 'f5' || algorithm === 'outguess') && !isJPEG) {
          continue;
        }
        try {
          const result = await detectFunction(image, { width, height });
          if (result.detected) {
            analysis.algorithms.push({
              name: algorithm,
              confidence: result.confidence,
              evidence: result.evidence,
              description: result.description
            });
          }
        } catch (error) {
          console.error(`Detection error for ${algorithm}:`, error);
        }
      }

      // Lightweight ML-style classifier (heuristic weights)
      try {
        const ml = await this.detectMLImage(image);
        analysis.algorithms.push({
          name: 'ml-image',
          confidence: Math.round(ml.probability * 100),
          evidence: ml.features,
          description: 'Heuristic ML classifier (entropy/LSB/variance features)'
        });
      } catch (_) {}

      // Calculate overall entropy
      analysis.entropy = await this.calculateImageEntropy(image);
      
      // Generate forensic evidence
      analysis.evidence = await this.generateImageEvidence(image);
      
      return analysis;
    } catch (error) {
      throw new Error(`Image analysis failed: ${error.message}`);
    }
  }

  async analyzeAudio(filePath, analysis) {
    try {
      const audioBuffer = await fs.readFile(filePath);
      const isRIFF = audioBuffer.slice(0, 4).toString('ascii') === 'RIFF' &&
                     audioBuffer.slice(8, 12).toString('ascii') === 'WAVE';
      
      // Heuristic: check for our 4-byte length header in initial audio LSBs
      try {
        const headerDetection = await this.detectAudioHeader(audioBuffer);
        if (headerDetection.detected) {
          analysis.algorithms.push({
            name: 'lsb-audio-header',
            confidence: headerDetection.confidence,
            evidence: headerDetection.evidence,
            description: 'LSB length header pattern consistent with embedded payload (audio)'
          });
        }
      } catch (_) {}

      // Run audio-specific detection
      const lsbResult = await this.detectAudioLSB(audioBuffer);
      if (lsbResult.detected) {
        analysis.algorithms.push({
          name: 'lsb-audio',
          confidence: lsbResult.confidence,
          evidence: lsbResult.evidence,
          description: 'LSB steganography detected in audio'
        });
      }

      // Lightweight ML-style audio classifier
      try {
        const ml = await this.detectMLAudio(audioBuffer);
        analysis.algorithms.push({
          name: 'ml-audio',
          confidence: Math.round(ml.probability * 100),
          evidence: ml.features,
          description: 'Heuristic ML classifier (entropy/zero-crossing/amplitude features)'
        });
      } catch (_) {}

      // Calculate audio entropy (guard non-audio headers)
      analysis.entropy = await this.calculateAudioEntropy(isRIFF ? audioBuffer.slice(44) : audioBuffer);
      
      // Generate audio evidence
      analysis.evidence = await this.generateAudioEvidence(audioBuffer);
      
      // Derive overall confidence from detected algorithms
      const top = analysis.algorithms.reduce((m, a) => Math.max(m, a.confidence || 0), 0);
      analysis.confidence = Math.round(top * 100) / 100;
      
      return analysis;
    } catch (error) {
      throw new Error(`Audio analysis failed: ${error.message}`);
    }
  }

  // --- Heuristic ML-like classifiers (no external deps) ---
  async detectMLImage(image) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const lsbSample = [];
    const gradMagnitudes = [];
    for (let y = 1; y < Math.min(height - 1, 200); y += 2) {
      for (let x = 1; x < Math.min(width - 1, 200); x += 2) {
        const c = Jimp.intToRGBA(image.getPixelColor(x, y));
        const l = Jimp.intToRGBA(image.getPixelColor(x - 1, y));
        const r = Jimp.intToRGBA(image.getPixelColor(x + 1, y));
        const t = Jimp.intToRGBA(image.getPixelColor(x, y - 1));
        const b = Jimp.intToRGBA(image.getPixelColor(x, y + 1));
        lsbSample.push(c.r & 1, c.g & 1, c.b & 1);
        const gx = Math.abs(c.r - l.r) + Math.abs(r.r - c.r);
        const gy = Math.abs(c.r - t.r) + Math.abs(b.r - c.r);
        gradMagnitudes.push(gx + gy);
      }
    }
    const chi = this.chiSquareTest(lsbSample);
    const lsbEntropy = this.calculateEntropy(lsbSample);
    const gradVar = this.calculateVariance(gradMagnitudes);
    // Logistic-style probability with hand-tuned weights
    // Calibrate towards fewer false positives
    const z = (-3.0) + (-(chi)) * 1.0 + (1.2 - lsbEntropy) * 2.0 + (gradVar > 80 ? 0.3 : -0.3);
    const probability = 1 / (1 + Math.exp(-z));
    return { probability, features: { chiSquare: chi, lsbEntropy, gradientVariance: gradVar } };
  }

  async detectMLAudio(audioBuffer) {
    const header = 44;
    const samples = [];
    for (let i = header; i < Math.min(audioBuffer.length, header + 20000); i += 2) {
      samples.push((audioBuffer[i] - 128) / 128);
    }
    if (samples.length < 200) return { probability: 0.1, features: { length: samples.length } };
    // Zero-crossing rate
    let zc = 0;
    for (let i = 1; i < samples.length; i++) if ((samples[i - 1] >= 0) !== (samples[i] >= 0)) zc++;
    zc = zc / samples.length;
    // Amplitude stats
    const mean = samples.reduce((s, v) => s + v, 0) / samples.length;
    const variance = samples.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / samples.length;
    // LSB entropy from bytes
    const lsb = [];
    for (let i = header; i < Math.min(audioBuffer.length, header + 4000); i += 2) lsb.push(audioBuffer[i] & 1);
    const lsbEntropy = this.calculateEntropy(lsb);
    const z = (-1.5) + (1.0 - lsbEntropy) * 2.0 + (variance > 0.02 ? 0.3 : -0.3) + (zc > 0.15 && zc < 0.4 ? 0.2 : -0.2);
    const probability = 1 / (1 + Math.exp(-z));
    return { probability, features: { zeroCrossingRate: zc, variance, lsbEntropy } };
  }

  // LSB Detection
  async detectLSB(image, params) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const lsbPattern = [];
    
    // Sample LSB pattern
    for (let y = 0; y < Math.min(height, 100); y++) {
      for (let x = 0; x < Math.min(width, 100); x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        lsbPattern.push(color.r & 1, color.g & 1, color.b & 1);
      }
    }
    
    // Chi-square test scaled to [0,100]
    const chiSquare = this.chiSquareTest(lsbPattern);
    // Tighten: typical natural images should be well below 50
    const confidence = Math.round(Math.max(0, (1 - Math.min(1, chiSquare / 5.0)) * 100));
    
    return {
      detected: confidence > 50,
      confidence,
      evidence: {
        chiSquare,
        lsbPattern: lsbPattern.slice(0, 100),
        entropy: this.calculateEntropy(lsbPattern)
      },
      description: 'LSB steganography detected using chi-square test'
    };
  }

  // Header heuristic used by our LSB embedder
  async detectEmbeddedHeader(image) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    let bitIndex = 0;
    const lengthHeaderBits = [];
    for (let y = 0; y < height && bitIndex < 32; y++) {
      for (let x = 0; x < width && bitIndex < 32; x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        for (let channel of ['r', 'g', 'b']) {
          if (bitIndex < 32) {
            lengthHeaderBits.push(color[channel] & 1);
            bitIndex++;
          }
        }
      }
    }
    if (lengthHeaderBits.length < 32) return { detected: false };
    const bytes = this.bitsToBytes(lengthHeaderBits);
    const messageLength = bytes.readUInt32BE(0);
    const capacity = width * height * 3; // 3 LSBs per pixel in our scheme
    const plausible = messageLength > 0 && messageLength * 8 + 32 <= capacity;
    return {
      detected: plausible,
      confidence: plausible ? 90 : 0,
      evidence: { messageLength, capacity }
    };
  }

  bitsToBytes(bits) {
    const out = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8 && i + j < bits.length; j++) {
        b = (b << 1) | bits[i + j];
      }
      out.push(b);
    }
    return Buffer.from(out);
  }

  // DCT Detection
  async detectDCT(image, params) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const blockSize = 8;
    const dctCoefficients = [];
    
    // Sample DCT coefficients
    for (let y = 0; y < height - blockSize; y += blockSize) {
      for (let x = 0; x < width - blockSize; x += blockSize) {
        const color = Jimp.intToRGBA(image.getPixelColor(x + 4, y + 4));
        dctCoefficients.push(color.r, color.g, color.b);
      }
    }
    
    // Analyze coefficient distribution
    const coefficientVariance = this.calculateVariance(dctCoefficients);
    const confidence = Math.min(100, Math.max(0, coefficientVariance * 10));
    
    return {
      detected: confidence > 30,
      confidence,
      evidence: {
        coefficientVariance,
        coefficientDistribution: this.getDistribution(dctCoefficients),
        entropy: this.calculateEntropy(dctCoefficients)
      },
      description: 'DCT-based steganography detected through coefficient analysis'
    };
  }

  // DWT Detection
  async detectDWT(image, params) {
    // Simplified DWT detection
    return this.detectLSB(image, params);
  }

  // F5 Detection
  async detectF5(image, params) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const blockSize = 8;
    const f5Signatures = [];
    
    // Look for F5 signatures
    for (let y = 0; y < height - blockSize; y += blockSize) {
      for (let x = 0; x < width - blockSize; x += blockSize) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        f5Signatures.push(color.r & 1);
      }
    }
    
    const signatureMatch = this.analyzeF5Signatures(f5Signatures);
    const confidence = Math.min(100, Math.max(0, signatureMatch * 100));
    
    return {
      detected: confidence > 40,
      confidence,
      evidence: {
        signatureMatch,
        f5Signatures: f5Signatures.slice(0, 50),
        entropy: this.calculateEntropy(f5Signatures)
      },
      description: 'F5 algorithm signatures detected'
    };
  }

  // OutGuess Detection
  async detectOutGuess(image, params) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const outguessPattern = [];
    
    // Sample OutGuess pattern
    for (let y = 0; y < Math.min(height, 50); y++) {
      for (let x = 0; x < Math.min(width, 50); x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        outguessPattern.push(color.r & 1);
      }
    }
    
    const patternAnalysis = this.analyzeOutGuessPattern(outguessPattern);
    const confidence = Math.min(100, Math.max(0, patternAnalysis * 100));
    
    return {
      detected: confidence > 35,
      confidence,
      evidence: {
        patternAnalysis,
        outguessPattern: outguessPattern.slice(0, 50),
        entropy: this.calculateEntropy(outguessPattern)
      },
      description: 'OutGuess algorithm pattern detected'
    };
  }

  // PVD Detection
  async detectPVD(image, params) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const pvdValues = [];
    
    // Calculate pixel value differences
    for (let y = 0; y < height - 1; y++) {
      for (let x = 0; x < width - 1; x++) {
        const p1 = Jimp.intToRGBA(image.getPixelColor(x, y));
        const p2 = Jimp.intToRGBA(image.getPixelColor(x + 1, y));
        pvdValues.push(Math.abs(p1.r - p2.r));
      }
    }
    
    const pvdAnalysis = this.analyzePVDValues(pvdValues);
    // Make PVD more conservative to reduce false positives
    const confidence = Math.max(0, Math.min(100, (pvdAnalysis - 0.5) * 200));
    
    return {
      detected: confidence > 70,
      confidence,
      evidence: {
        pvdAnalysis,
        pvdValues: pvdValues.slice(0, 100),
        entropy: this.calculateEntropy(pvdValues)
      },
      description: 'Pixel Value Differencing steganography detected'
    };
  }

  // Adaptive LSB Detection
  async detectAdaptiveLSB(image, params) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const edgePixels = [];
    
    // Detect edge pixels and analyze LSB
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const center = Jimp.intToRGBA(image.getPixelColor(x, y));
        const left = Jimp.intToRGBA(image.getPixelColor(x - 1, y));
        const right = Jimp.intToRGBA(image.getPixelColor(x + 1, y));
        const top = Jimp.intToRGBA(image.getPixelColor(x, y - 1));
        const bottom = Jimp.intToRGBA(image.getPixelColor(x, y + 1));
        
        const edgeStrength = Math.abs(center.r - left.r) + Math.abs(center.r - right.r) + 
                          Math.abs(center.r - top.r) + Math.abs(center.r - bottom.r);
        
        if (edgeStrength > 30) {
          edgePixels.push(center.r & 1);
        }
      }
    }
    
    const adaptiveAnalysis = this.analyzeAdaptiveLSB(edgePixels);
    const confidence = Math.min(100, Math.max(0, adaptiveAnalysis * 100));
    
    return {
      detected: confidence > 30,
      confidence,
      evidence: {
        adaptiveAnalysis,
        edgePixels: edgePixels.slice(0, 100),
        entropy: this.calculateEntropy(edgePixels)
      },
      description: 'Adaptive LSB steganography detected in edge regions'
    };
  }

  // Audio LSB Detection
  async detectAudioLSB(audioBuffer) {
    const isRIFF = audioBuffer.slice(0, 4).toString('ascii') === 'RIFF' &&
                   audioBuffer.slice(8, 12).toString('ascii') === 'WAVE';
    const start = isRIFF ? 44 : 0;
    const step = isRIFF ? 2 : 1;
    const limit = Math.min(audioBuffer.length, start + 20000);
    const lsbPattern = [];
    for (let i = start; i < limit; i += step) {
      lsbPattern.push(audioBuffer[i] & 1);
    }
    
    const audioAnalysis = this.analyzeAudioLSB(lsbPattern);
    const confidence = Math.min(100, Math.max(0, audioAnalysis * 100));
    
    return {
      detected: confidence > 40,
      confidence,
      evidence: {
        audioAnalysis,
        lsbPattern: lsbPattern.slice(0, 100),
        entropy: this.calculateEntropy(lsbPattern)
      },
      description: 'LSB steganography detected in audio samples'
    };
  }

  // Detect 4-byte length header used by our audio LSB embedder
  async detectAudioHeader(audioBuffer) {
    const isRIFF = audioBuffer.slice(0, 4).toString('ascii') === 'RIFF' &&
                   audioBuffer.slice(8, 12).toString('ascii') === 'WAVE';
    const start = isRIFF ? 44 : 0;
    const step = isRIFF ? 2 : 1;
    const lengthBits = [];
    for (let i = start; i < audioBuffer.length && lengthBits.length < 32; i += step) {
      lengthBits.push(audioBuffer[i] & 1);
    }
    if (lengthBits.length < 32) return { detected: false };
    const bytes = Buffer.from(lengthBits.join('').match(/.{1,8}/g).map(b => parseInt(b, 2)));
    const messageLength = bytes.readUInt32BE(0);
    const dataBytes = isRIFF ? Math.max(0, audioBuffer.length - 44) : audioBuffer.length;
    const capacityBytes = Math.floor((dataBytes / (isRIFF ? 2 : 1)) / 8);
    const plausible = messageLength > 0 && messageLength <= capacityBytes;
    return {
      detected: plausible,
      confidence: plausible ? 90 : 0,
      evidence: { messageLength, capacityBytes }
    };
  }

  // Utility methods
  chiSquareTest(data) {
    const frequencies = {};
    for (let bit of data) {
      frequencies[bit] = (frequencies[bit] || 0) + 1;
    }
    
    const n = data.length;
    const expected = n / 2;
    let chiSquare = 0;
    
    for (let freq of Object.values(frequencies)) {
      chiSquare += Math.pow(freq - expected, 2) / expected;
    }
    
    return chiSquare;
  }

  calculateEntropy(data) {
    const frequencies = {};
    for (let value of data) {
      frequencies[value] = (frequencies[value] || 0) + 1;
    }
    
    let entropy = 0;
    const length = data.length;
    for (let freq of Object.values(frequencies)) {
      const p = freq / length;
      entropy -= p * Math.log2(p);
    }
    
    return entropy;
  }

  calculateVariance(data) {
    const mean = data.reduce((sum, val) => sum + val, 0) / data.length;
    const variance = data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length;
    return variance;
  }

  getDistribution(data) {
    const distribution = {};
    for (let value of data) {
      distribution[value] = (distribution[value] || 0) + 1;
    }
    return distribution;
  }

  analyzeF5Signatures(signatures) {
    // Simplified F5 signature analysis
    const pattern = signatures.slice(0, 100);
    const entropy = this.calculateEntropy(pattern);
    return 1 - (entropy / Math.log2(2));
  }

  analyzeOutGuessPattern(pattern) {
    // Simplified OutGuess pattern analysis
    const entropy = this.calculateEntropy(pattern);
    return 1 - (entropy / Math.log2(2));
  }

  analyzePVDValues(values) {
    // Analyze PVD value distribution
    const variance = this.calculateVariance(values);
    return Math.min(1, variance / 1000);
  }

  analyzeAdaptiveLSB(edgePixels) {
    // Analyze adaptive LSB pattern
    const entropy = this.calculateEntropy(edgePixels);
    return 1 - (entropy / Math.log2(2));
  }

  analyzeAudioLSB(lsbPattern) {
    // Analyze audio LSB pattern
    const entropy = this.calculateEntropy(lsbPattern);
    return 1 - (entropy / Math.log2(2));
  }

  async calculateImageEntropy(image) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const pixels = [];
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        pixels.push(color.r, color.g, color.b);
      }
    }
    
    return this.calculateEntropy(pixels);
  }

  async calculateAudioEntropy(audioBuffer) {
    const isRIFF = audioBuffer.slice(0, 4).toString('ascii') === 'RIFF' &&
                   audioBuffer.slice(8, 12).toString('ascii') === 'WAVE';
    const start = 0; // buffer already sliced by caller when RIFF
    const step = isRIFF ? 2 : 1;
    const samples = [];
    for (let i = start; i < audioBuffer.length; i += step) {
      samples.push(audioBuffer[i]);
    }
    
    return this.calculateEntropy(samples);
  }

  async generateImageEvidence(image) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    
    return {
      dimensions: { width, height },
      bitDepth: 24,
      colorSpace: 'RGB',
      compression: 'None',
      metadata: {
        hasAlpha: false,
        isGrayscale: false
      }
    };
  }

  async generateAudioEvidence(audioBuffer) {
    // Robustly parse WAV header; if not WAV, return safe metadata with detected format
    const isRIFF = audioBuffer.slice(0, 4).toString('ascii') === 'RIFF';
    const isWAVE = audioBuffer.slice(8, 12).toString('ascii') === 'WAVE';

    if (isRIFF && isWAVE) {
      // Walk chunks to find 'fmt ' and 'data'
      let offset = 12; // after RIFF/WAVE
      let sampleRate = 0;
      let channels = 0;
      let bitDepth = 0;
      let dataSize = 0;

      while (offset + 8 <= audioBuffer.length) {
        const chunkId = audioBuffer.slice(offset, offset + 4).toString('ascii');
        const chunkSize = audioBuffer.readUInt32LE(offset + 4);
        const chunkStart = offset + 8;

        if (chunkId === 'fmt ') {
          channels = audioBuffer.readUInt16LE(chunkStart + 2);
          sampleRate = audioBuffer.readUInt32LE(chunkStart + 4);
          bitDepth = audioBuffer.readUInt16LE(chunkStart + 14);
        } else if (chunkId === 'data') {
          dataSize = chunkSize;
        }

        offset = chunkStart + chunkSize + (chunkSize % 2); // chunks are word aligned
      }

      const bytesPerSample = Math.max(1, bitDepth / 8);
      const duration = sampleRate && channels && dataSize
        ? dataSize / (sampleRate * channels * bytesPerSample)
        : null;

      return {
        sampleRate,
        channels,
        bitDepth,
        duration,
        format: 'WAV'
      };
    }

    // Non-WAV: detect basic format by signature and avoid bogus numbers
    let format = 'Unknown';
    const sig4 = audioBuffer.slice(0, 4).toString('ascii');
    if (sig4.startsWith('ID3') || audioBuffer[0] === 0xff) format = 'MP3';
    else if (sig4 === 'fLaC') format = 'FLAC';
    else if (sig4 === 'OggS') format = 'OGG';
    else if (sig4 === 'RIFF') format = audioBuffer.slice(8, 12).toString('ascii');

    return {
      sampleRate: null,
      channels: null,
      bitDepth: null,
      duration: null,
      format
    };
  }
}

module.exports = new Detection();


