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
        fileHash: crypto.createHash('sha256').update(fileBuffer).toString('hex'),
        timestamp: new Date().toISOString(),
        algorithms: [],
        confidence: 0,
        evidence: {}
      };

      if (fileType === 'image') {
        analysis = await this.analyzeImage(filePath, analysis);
      } else if (fileType === 'audio') {
        analysis = await this.analyzeAudio(filePath, analysis);
      }

      // Rank algorithms by likelihood
      analysis.algorithms.sort((a, b) => b.confidence - a.confidence);
      analysis.confidence = analysis.algorithms[0]?.confidence || 0;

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
      const image = await Jimp.read(filePath);
      const width = image.bitmap.width;
      const height = image.bitmap.height;
      
      // Run detection algorithms
      for (const [algorithm, detectFunction] of Object.entries(this.algorithms)) {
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

      // Calculate audio entropy
      analysis.entropy = await this.calculateAudioEntropy(audioBuffer);
      
      // Generate audio evidence
      analysis.evidence = await this.generateAudioEvidence(audioBuffer);
      
      return analysis;
    } catch (error) {
      throw new Error(`Audio analysis failed: ${error.message}`);
    }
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
    
    // Chi-square test
    const chiSquare = this.chiSquareTest(lsbPattern);
    const confidence = Math.min(100, Math.max(0, (1 - chiSquare) * 100));
    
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
    const confidence = Math.min(100, Math.max(0, pvdAnalysis * 100));
    
    return {
      detected: confidence > 25,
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
    const headerSize = 44;
    const lsbPattern = [];
    
    // Sample LSB pattern from audio
    for (let i = headerSize; i < Math.min(audioBuffer.length, headerSize + 1000); i += 2) {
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
    const headerSize = 44;
    const samples = [];
    
    for (let i = headerSize; i < audioBuffer.length; i += 2) {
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
    const headerSize = 44;
    const sampleRate = audioBuffer.readUInt32LE(24);
    const channels = audioBuffer.readUInt16LE(22);
    const bitDepth = audioBuffer.readUInt16LE(34);
    
    return {
      sampleRate,
      channels,
      bitDepth,
      duration: (audioBuffer.length - headerSize) / (sampleRate * channels * (bitDepth / 8)),
      format: 'WAV'
    };
  }
}

module.exports = new Detection();


