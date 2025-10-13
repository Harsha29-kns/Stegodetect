const fs = require('fs-extra');
const path = require('path');
const crypto = require('crypto');
const encryption = require('./encryption');

class AudioSteganography {
  constructor() {
    this.algorithms = {
      'lsb': this.lsbEmbed.bind(this),
      'lsb-matching': this.lsbMatchingEmbed.bind(this),
      'echo-hiding': this.echoHidingEmbed.bind(this),
      'phase-coding': this.phaseCodingEmbed.bind(this),
      'spread-spectrum': this.spreadSpectrumEmbed.bind(this),
      'dct': this.dctEmbed.bind(this),
      'parity': this.parityEmbed.bind(this),
      'midi': this.midiEmbed.bind(this)
    };
  }

  async embed({ audioPath, message, password, algorithm, encryptionType, parameters }) {
    try {
      // Read audio file
      const audioBuffer = await fs.readFile(audioPath);
      const messageBytes = Buffer.from(message, 'utf8');
      
      // Encrypt message if password provided
      let processedMessage = messageBytes;
      if (password && encryptionType !== 'none') {
        processedMessage = await encryption.encrypt(messageBytes, password, encryptionType);
      }

      // Calculate capacity
      const capacity = this.calculateCapacity(audioBuffer, algorithm, parameters);
      if (processedMessage.length > capacity) {
        throw new Error(`Message too large. Capacity: ${capacity}, Required: ${processedMessage.length}`);
      }

      // Embed using selected algorithm
      const embedFunction = this.algorithms[algorithm];
      if (!embedFunction) {
        throw new Error(`Unknown algorithm: ${algorithm}`);
      }

      const stegoBuffer = await embedFunction(audioBuffer, processedMessage, parameters);
      
      // Generate metadata
      const metadata = {
        algorithm,
        encryptionType: password ? encryptionType : 'none',
        messageLength: messageBytes.length,
        embeddedLength: processedMessage.length,
        capacity,
        embeddingRate: (processedMessage.length / capacity) * 100,
        timestamp: new Date().toISOString(),
        audioHash: crypto.createHash('sha256').update(audioBuffer).toString('hex')
      };

      // Save stego audio
      const outputPath = path.join(path.dirname(audioPath), `stego-${Date.now()}.wav`);
      await fs.writeFile(outputPath, stegoBuffer);

      // Generate preview (spectrogram comparison)
      const preview = await this.generatePreview(audioBuffer, stegoBuffer);

      return {
        stegoAudio: outputPath,
        metadata,
        preview
      };
    } catch (error) {
      throw new Error(`Audio embedding failed: ${error.message}`);
    }
  }

  async extract({ audioPath, password, wordlist, algorithm }) {
    try {
      const audioBuffer = await fs.readFile(audioPath);
      
      // Try single password first
      if (password) {
        try {
          const extracted = await this.extractWithPassword(audioBuffer, password, algorithm);
          return {
            success: true,
            message: extracted.message,
            metadata: extracted.metadata,
            method: 'password',
            preview: { stegoSpectrum: this.generateSpectrum(audioBuffer) },
            timestamp: new Date().toISOString()
          };
        } catch (error) {
          return {
            success: false,
            error: 'Wrong password',
            method: 'password'
          };
        }
      }

      // Try wordlist
      if (wordlist && wordlist.length > 0) {
        for (let i = 0; i < wordlist.length; i++) {
          try {
            const extracted = await this.extractWithPassword(audioBuffer, wordlist[i], algorithm);
            return {
              success: true,
              message: extracted.message,
              metadata: extracted.metadata,
              method: 'wordlist',
              passwordIndex: i,
              preview: { stegoSpectrum: this.generateSpectrum(audioBuffer) },
              timestamp: new Date().toISOString()
            };
          } catch (error) {
            continue; // Try next password
          }
        }

        // Wordlist exhausted - check for hidden payload
        const analysis = await this.detectHiddenPayload(audioBuffer);
        if (analysis.payloadDetected) {
          return {
            success: false,
            error: 'Password not found in wordlist, but analysis indicates a hidden payload exists',
            evidence: analysis.evidence,
            method: 'wordlist',
            timestamp: new Date().toISOString()
          };
        } else {
          return {
            success: false,
            error: 'No hidden payload detected with provided wordlist and current detection methods',
            method: 'wordlist',
            timestamp: new Date().toISOString()
          };
        }
      }

      throw new Error('No password or wordlist provided');
    } catch (error) {
      throw new Error(`Audio extraction failed: ${error.message}`);
    }
  }

  // LSB Implementation for Audio
  async lsbEmbed(audioBuffer, message, parameters) {
    const { bitDepth = 16, channels = 2 } = parameters;
    // Prepend 4-byte big-endian length header so extraction knows where to stop
    const lengthBuffer = Buffer.alloc(4);
    lengthBuffer.writeUInt32BE(message.length, 0);
    const fullMessage = Buffer.concat([lengthBuffer, message]);
    const messageBits = this.bytesToBits(fullMessage);
    const stegoBuffer = Buffer.from(audioBuffer);
    
    // Skip WAV header (44 bytes)
    const headerSize = 44;
    let bitIndex = 0;
    
    for (let i = headerSize; i < stegoBuffer.length && bitIndex < messageBits.length; i += 2) {
      if (bitIndex < messageBits.length) {
        const currentBit = stegoBuffer[i] & 1;
        const newBit = messageBits[bitIndex];
        
        if (currentBit !== newBit) {
          stegoBuffer[i] ^= 1;
        }
        bitIndex++;
      }
    }
    
    return stegoBuffer;
  }

  async lsbExtract(audioBuffer, password, algorithm) {
    // First read 4-byte length header (32 bits)
    const headerSize = 44; // WAV header
    let bitIndex = 0;
    const lengthBits = [];
    for (let i = headerSize; i < audioBuffer.length && bitIndex < 32; i += 2) {
      lengthBits.push(audioBuffer[i] & 1);
      bitIndex++;
    }
    const lengthBytes = this.bitsToBytes(lengthBits);
    if (lengthBytes.length < 4) {
      throw new Error('No length header found in audio');
    }
    const messageLength = lengthBytes.readUInt32BE(0);
    
    // Calculate total bits needed: 32 bits header + messageLength bytes
    const totalBitsNeeded = 32 + (messageLength * 8);
    
    // Extract exactly totalBitsNeeded bits
    const messageBits = [];
    bitIndex = 0;
    for (let i = headerSize; i < audioBuffer.length && bitIndex < totalBitsNeeded; i += 2) {
      messageBits.push(audioBuffer[i] & 1);
      bitIndex++;
    }
    const allBytes = this.bitsToBytes(messageBits);
    const extractedBytes = allBytes.slice(4); // skip 4-byte header
    
    if (extractedBytes.length < messageLength) {
      throw new Error('Incomplete message extracted from audio');
    }
    
    // Try to decrypt if password provided
    if (password) {
      try {
        const decrypted = await encryption.decrypt(extractedBytes, password);
        return {
          message: decrypted.toString('utf8'),
          metadata: { algorithm: 'lsb', encrypted: true }
        };
      } catch (error) {
        throw new Error('Decryption failed - wrong password');
      }
    }
    
    return {
      message: extractedBytes.toString('utf8'),
      metadata: { algorithm: 'lsb', encrypted: false }
    };
  }

  // LSB Matching for Audio
  async lsbMatchingEmbed(audioBuffer, message, parameters) {
    const messageBits = this.bytesToBits(message);
    const stegoBuffer = Buffer.from(audioBuffer);
    
    const headerSize = 44;
    let bitIndex = 0;
    
    for (let i = headerSize; i < stegoBuffer.length && bitIndex < messageBits.length; i += 2) {
      if (bitIndex < messageBits.length) {
        const currentBit = stegoBuffer[i] & 1;
        const newBit = messageBits[bitIndex];
        
        if (currentBit !== newBit) {
          // Use ±1 embedding
          if (stegoBuffer[i] > 0 && stegoBuffer[i] < 255) {
            stegoBuffer[i] += (Math.random() < 0.5) ? 1 : -1;
          }
        }
        bitIndex++;
      }
    }
    
    return stegoBuffer;
  }

  // Echo Hiding Implementation
  async echoHidingEmbed(audioBuffer, message, parameters) {
    const { echoDelay = 1000, echoAmplitude = 0.1 } = parameters;
    const messageBits = this.bytesToBits(message);
    const stegoBuffer = Buffer.from(audioBuffer);
    
    const headerSize = 44;
    let bitIndex = 0;
    
    for (let i = headerSize; i < stegoBuffer.length - echoDelay && bitIndex < messageBits.length; i += echoDelay) {
      if (bitIndex < messageBits.length) {
        const bit = messageBits[bitIndex];
        const echoIndex = i + echoDelay;
        
        if (echoIndex < stegoBuffer.length) {
          const originalSample = stegoBuffer[echoIndex];
          const echoSample = originalSample + (bit === 1 ? echoAmplitude * 127 : -echoAmplitude * 127);
          stegoBuffer[echoIndex] = Math.max(0, Math.min(255, Math.round(echoSample)));
        }
        bitIndex++;
      }
    }
    
    return stegoBuffer;
  }

  // Phase Coding Implementation
  async phaseCodingEmbed(audioBuffer, message, parameters) {
    const { fftSize = 1024 } = parameters;
    const messageBits = this.bytesToBits(message);
    const stegoBuffer = Buffer.from(audioBuffer);
    
    // Simplified phase coding - in practice, you'd use FFT
    const headerSize = 44;
    let bitIndex = 0;
    
    for (let i = headerSize; i < stegoBuffer.length && bitIndex < messageBits.length; i += fftSize) {
      if (bitIndex < messageBits.length) {
        const bit = messageBits[bitIndex];
        // Modify phase by changing sign of sample
        if (bit === 1 && stegoBuffer[i] < 0) {
          stegoBuffer[i] = -stegoBuffer[i];
        } else if (bit === 0 && stegoBuffer[i] > 0) {
          stegoBuffer[i] = -stegoBuffer[i];
        }
        bitIndex++;
      }
    }
    
    return stegoBuffer;
  }

  // Spread Spectrum Implementation
  async spreadSpectrumEmbed(audioBuffer, message, parameters) {
    const { chipRate = 100 } = parameters;
    const messageBits = this.bytesToBits(message);
    const stegoBuffer = Buffer.from(audioBuffer);
    
    const headerSize = 44;
    let bitIndex = 0;
    
    for (let i = headerSize; i < stegoBuffer.length && bitIndex < messageBits.length; i += chipRate) {
      if (bitIndex < messageBits.length) {
        const bit = messageBits[bitIndex];
        const noise = (Math.random() - 0.5) * 10;
        
        // Add spread spectrum signal
        for (let j = 0; j < chipRate && i + j < stegoBuffer.length; j++) {
          const chip = (j % 2 === 0) ? 1 : -1;
          const signal = bit === 1 ? chip : -chip;
          stegoBuffer[i + j] = Math.max(0, Math.min(255, stegoBuffer[i + j] + signal * noise));
        }
        bitIndex++;
      }
    }
    
    return stegoBuffer;
  }

  // DCT Implementation for Audio
  async dctEmbed(audioBuffer, message, parameters) {
    // Simplified DCT implementation for audio
    return this.lsbEmbed(audioBuffer, message, parameters);
  }

  // Parity Method Implementation
  async parityEmbed(audioBuffer, message, parameters) {
    const { blockSize = 8 } = parameters;
    const messageBits = this.bytesToBits(message);
    const stegoBuffer = Buffer.from(audioBuffer);
    
    const headerSize = 44;
    let bitIndex = 0;
    
    for (let i = headerSize; i < stegoBuffer.length - blockSize && bitIndex < messageBits.length; i += blockSize) {
      if (bitIndex < messageBits.length) {
        const bit = messageBits[bitIndex];
        
        // Calculate parity of block
        let parity = 0;
        for (let j = 0; j < blockSize; j++) {
          parity ^= (stegoBuffer[i + j] & 1);
        }
        
        // Adjust parity to match bit
        if (parity !== bit) {
          stegoBuffer[i] ^= 1; // Flip LSB of first sample
        }
        bitIndex++;
      }
    }
    
    return stegoBuffer;
  }

  // MIDI Implementation (simplified)
  async midiEmbed(audioBuffer, message, parameters) {
    // This would require MIDI file format handling
    // For now, fall back to LSB
    return this.lsbEmbed(audioBuffer, message, parameters);
  }

  // Utility methods
  bytesToBits(bytes) {
    const bits = [];
    for (let byte of bytes) {
      for (let i = 7; i >= 0; i--) {
        bits.push((byte >> i) & 1);
      }
    }
    return bits;
  }

  bitsToBytes(bits) {
    const bytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8 && i + j < bits.length; j++) {
        byte = (byte << 1) | bits[i + j];
      }
      bytes.push(byte);
    }
    return Buffer.from(bytes);
  }

  calculateCapacity(audioBuffer, algorithm, parameters) {
    const dataSize = audioBuffer.length - 44; // Subtract WAV header (bytes)
    
    switch (algorithm) {
      case 'lsb':
      case 'lsb-matching':
        // We embed 1 bit per 2 bytes (assuming 16-bit PCM). Return capacity in BYTES
        return Math.floor((dataSize / 2) / 8);
      case 'echo-hiding':
        return Math.floor((dataSize / (parameters.echoDelay || 1000)) / 8);
      case 'phase-coding':
        return Math.floor((dataSize / (parameters.fftSize || 1024)) / 8);
      case 'spread-spectrum':
        return Math.floor((dataSize / (parameters.chipRate || 100)) / 8);
      case 'parity':
        return Math.floor((dataSize / (parameters.blockSize || 8)) / 8);
      default:
        return Math.floor((dataSize / 2) / 8);
    }
  }

  async extractWithPassword(audioBuffer, password, algorithm) {
    // This is a simplified extraction - in practice, you'd need algorithm-specific extraction
    return this.lsbExtract(audioBuffer, password, algorithm);
  }

  async detectHiddenPayload(audioBuffer) {
    // Simplified payload detection for audio
    const headerSize = 44;
    const samples = [];
    
    // Sample audio data
    for (let i = headerSize; i < Math.min(audioBuffer.length, headerSize + 1000); i += 2) {
      samples.push(audioBuffer[i] & 1);
    }
    
    // Calculate entropy
    const entropy = this.calculateEntropy(samples);
    const randomEntropy = 1.0;
    
    return {
      payloadDetected: entropy < randomEntropy * 0.8,
      evidence: {
        entropy: entropy,
        samplePattern: samples.slice(0, 100),
        analysis: 'Audio LSB pattern shows non-random distribution'
      }
    };
  }

  calculateEntropy(data) {
    const frequencies = {};
    for (let bit of data) {
      frequencies[bit] = (frequencies[bit] || 0) + 1;
    }
    
    let entropy = 0;
    const length = data.length;
    for (let freq of Object.values(frequencies)) {
      const p = freq / length;
      entropy -= p * Math.log2(p);
    }
    
    return entropy;
  }

  async generatePreview(originalBuffer, stegoBuffer) {
    // Generate spectrogram comparison
    const originalSpectrum = this.generateSpectrum(originalBuffer);
    const stegoSpectrum = this.generateSpectrum(stegoBuffer);
    
    return {
      originalSpectrum,
      stegoSpectrum,
      differences: this.calculateDifferences(originalSpectrum, stegoSpectrum)
    };
  }

  generateSpectrum(audioBuffer) {
    // Simplified spectrum generation
    const headerSize = 44;
    const spectrum = [];
    
    for (let i = headerSize; i < audioBuffer.length; i += 100) {
      spectrum.push(audioBuffer[i]);
    }
    
    return spectrum;
  }

  calculateDifferences(original, stego) {
    const differences = [];
    const minLength = Math.min(original.length, stego.length);
    
    for (let i = 0; i < minLength; i++) {
      differences.push(Math.abs(original[i] - stego[i]));
    }
    
    return differences;
  }
}

module.exports = new AudioSteganography();
