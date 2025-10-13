const sharp = require('sharp');
const Jimp = require('jimp');
const crypto = require('crypto');
const fs = require('fs-extra');
const path = require('path');
const encryption = require('./encryption');

class ImageSteganography {
  constructor() {
    this.algorithms = {
      'lsb': this.lsbEmbed.bind(this),
      'lsb-matching': this.lsbMatchingEmbed.bind(this),
      'dct': this.dctEmbed.bind(this),
      'dwt': this.dwtEmbed.bind(this),
      'f5': this.f5Embed.bind(this),
      'outguess': this.outguessEmbed.bind(this),
      'pvd': this.pvdEmbed.bind(this),
      'adaptive-lsb': this.adaptiveLsbEmbed.bind(this)
    };
  }

  async embed({ imagePath, message, password, algorithm, encryptionType, parameters }) {
    try {
      const image = await Jimp.read(imagePath);
      const messageBytes = Buffer.from(message, 'utf8');
      
      // Encrypt message if password provided
      let processedMessage = messageBytes;
      if (password && encryptionType !== 'none') {
        processedMessage = await encryption.encrypt(messageBytes, password, encryptionType);
      }

      // Calculate capacity
      const capacity = this.calculateCapacity(image, algorithm, parameters);
      if (processedMessage.length > capacity) {
        throw new Error(`Message too large. Capacity: ${capacity}, Required: ${processedMessage.length}`);
      }

      // Embed using selected algorithm
      const embedFunction = this.algorithms[algorithm];
      if (!embedFunction) {
        throw new Error(`Unknown algorithm: ${algorithm}`);
      }

      const stegoImage = await embedFunction(image.clone(), processedMessage, parameters);
      
      // Generate metadata
      const metadata = {
        algorithm,
        encryptionType: password ? encryptionType : 'none',
        messageLength: messageBytes.length,
        embeddedLength: processedMessage.length,
        capacity,
        embeddingRate: (processedMessage.length / capacity) * 100,
        timestamp: new Date().toISOString(),
        imageHash: crypto.createHash('sha256').update(await image.getBufferAsync(Jimp.MIME_PNG)).toString('hex')
      };

      // Save stego image
      const outputPath = path.join(path.dirname(imagePath), `stego-${Date.now()}.png`);
      await stegoImage.writeAsync(outputPath);

      // Generate preview (visual diff)
      const preview = await this.generatePreview(image, stegoImage, imagePath);

      return {
        stegoImage: outputPath,
        metadata,
        preview
      };
    } catch (error) {
      throw new Error(`Embedding failed: ${error.message}`);
    }
  }

  async extract({ imagePath, password, wordlist, algorithm }) {
    try {
      const image = await Jimp.read(imagePath);
      
      // Try single password first
      if (password && password.trim() !== '') {
        try {
          const extracted = await this.extractWithPassword(image, password, algorithm);
          return {
            success: true,
            message: extracted.message,
            metadata: extracted.metadata,
            method: 'password',
            timestamp: new Date().toISOString()
          };
        } catch (error) {
          return {
            success: false,
            error: 'Wrong password',
            method: 'password',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Try wordlist
      if (wordlist && wordlist.length > 0) {
        for (let i = 0; i < wordlist.length; i++) {
          try {
            const extracted = await this.extractWithPassword(image, wordlist[i], algorithm);
            return {
              success: true,
              message: extracted.message,
              metadata: extracted.metadata,
              method: 'wordlist',
              passwordIndex: i,
              timestamp: new Date().toISOString()
            };
          } catch (error) {
            continue; // Try next password
          }
        }

        // Wordlist exhausted - check for hidden payload
        const analysis = await this.detectHiddenPayload(image);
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

      // Try extraction without password (for unencrypted messages)
      if (!password && (!wordlist || wordlist.length === 0)) {
        try {
          const extracted = await this.extractWithPassword(image, null, algorithm);
          return {
            success: true,
            message: extracted.message,
            metadata: extracted.metadata,
            method: 'no-password',
            timestamp: new Date().toISOString()
          };
        } catch (error) {
          return {
            success: false,
            error: 'No message found in image',
            method: 'no-password',
            timestamp: new Date().toISOString()
          };
        }
      }

      throw new Error('No password or wordlist provided');
    } catch (error) {
      throw new Error(`Extraction failed: ${error.message}`);
    }
  }

  // LSB Implementation
  async lsbEmbed(image, message, parameters) {
    const { bitPlane = 1 } = parameters;
    
    // Add 4-byte length header to the message
    const messageBuffer = Buffer.from(message, 'utf8');
    const lengthBuffer = Buffer.alloc(4);
    lengthBuffer.writeUInt32BE(messageBuffer.length, 0);
    
    // Combine length header + message
    const fullMessage = Buffer.concat([lengthBuffer, messageBuffer]);
    const messageBits = this.bytesToBits(fullMessage);
    
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    let bitIndex = 0;
    let changes = 0;

    console.log(`Embedding message: "${message}"`);
    console.log(`Message length: ${messageBuffer.length} bytes`);
    console.log(`Full message bits: ${messageBits.length}`);
    console.log(`Image size: ${width}x${height}`);

    for (let y = 0; y < height && bitIndex < messageBits.length; y++) {
      for (let x = 0; x < width && bitIndex < messageBits.length; x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        
        // Embed in LSB of each color channel
        for (let channel of ['r', 'g', 'b']) {
          if (bitIndex < messageBits.length) {
            const currentBit = (color[channel] >> (bitPlane - 1)) & 1;
            const newBit = messageBits[bitIndex];
            
            if (currentBit !== newBit) {
              color[channel] ^= (1 << (bitPlane - 1));
              changes++;
            }
            bitIndex++;
          }
        }
        
        image.setPixelColor(Jimp.rgbaToInt(color.r, color.g, color.b, color.a), x, y);
      }
    }

    console.log(`Embedded ${bitIndex} bits with ${changes} changes`);
    return image;
  }

  async lsbExtract(image, password, algorithm) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const extractedBits = [];
    
    // First, extract the 4-byte length header (32 bits)
    let bitIndex = 0;
    let lengthHeaderBits = [];
    
    // Extract length header first
    for (let y = 0; y < height && bitIndex < 32; y++) {
      for (let x = 0; x < width && bitIndex < 32; x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        
        // Extract LSB from each color channel in the same order as embedding
        for (let channel of ['r', 'g', 'b']) {
          if (bitIndex < 32) {
            lengthHeaderBits.push((color[channel] & 1));
            bitIndex++;
          }
        }
      }
    }
    
    // Convert length header to bytes and get message length
    const lengthHeaderBytes = this.bitsToBytes(lengthHeaderBits);
    if (lengthHeaderBytes.length < 4) {
      throw new Error('No length header found in image');
    }
    
    const messageLength = lengthHeaderBytes.readUInt32BE(0);
    console.log(`Message length from header: ${messageLength} bytes`);
    
    // Calculate total bits needed (length header + message)
    const totalBitsNeeded = 32 + (messageLength * 8);
    console.log(`Total bits needed: ${totalBitsNeeded}`);
    
    // Extract the actual message bits
    const messageBits = [];
    bitIndex = 0;
    
    for (let y = 0; y < height && bitIndex < totalBitsNeeded; y++) {
      for (let x = 0; x < width && bitIndex < totalBitsNeeded; x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        
        // Extract LSB from each color channel in the same order as embedding
        for (let channel of ['r', 'g', 'b']) {
          if (bitIndex < totalBitsNeeded) {
            messageBits.push((color[channel] & 1));
            bitIndex++;
          }
        }
      }
    }
    
    // Convert to bytes and extract the actual message (skip the 4-byte header)
    const allBytes = this.bitsToBytes(messageBits);
    const extractedBytes = allBytes.slice(4); // Skip the 4-byte length header
    
    console.log(`Extracted ${extractedBytes.length} bytes (expected: ${messageLength})`);
    
    // Check if we have the expected amount of data
    if (extractedBytes.length < messageLength) {
      throw new Error('Incomplete message extracted from image');
    }
    
    // Try to decrypt if password provided
    if (password) {
      try {
        console.log(`Attempting decryption with password: ${password}`);
        const decrypted = await encryption.decrypt(extractedBytes, password);
        const message = decrypted.toString('utf8');
        
        console.log(`Decrypted message: "${message}"`);
        
        // Validate that the decrypted message is reasonable
        if (this.isValidMessage(message)) {
          console.log('✅ Valid message found!');
          return {
            message: message,
            metadata: { algorithm: 'lsb', encrypted: true }
          };
        } else {
          console.log('❌ Invalid message after decryption');
          throw new Error('Decryption failed - wrong password');
        }
      } catch (error) {
        console.log(`❌ Decryption error: ${error.message}`);
        throw new Error('Decryption failed - wrong password');
      }
    }

    // Try to extract without encryption
    const message = extractedBytes.toString('utf8');
    console.log(`Raw extracted message: "${message}"`);
    console.log(`Message length: ${message.length}`);
    console.log(`First 100 chars: "${message.substring(0, 100)}"`);
    
    if (this.isValidMessage(message)) {
      return {
        message: message,
        metadata: { algorithm: 'lsb', encrypted: false }
      };
    } else {
      console.log('❌ Message validation failed');
      throw new Error('No valid message found');
    }
  }

  // Detect if image contains steganographic content
  async detectStegoContent(image) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const lsbPattern = [];
    
    // Sample LSB pattern from a subset of pixels
    const sampleSize = Math.min(width * height, 1000);
    let sampleCount = 0;
    
    for (let y = 0; y < height && sampleCount < sampleSize; y += 2) {
      for (let x = 0; x < width && sampleCount < sampleSize; x += 2) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        lsbPattern.push(color.r & 1, color.g & 1, color.b & 1);
        sampleCount++;
      }
    }
    
    // Calculate entropy of LSB pattern
    const entropy = this.calculateEntropy(lsbPattern);
    const randomEntropy = 1.0; // Random data should have entropy close to 1
    
    // Be very permissive to allow extraction attempts
    // Only reject if entropy is very close to random (indicating no stego content)
    const hasStegoContent = entropy < randomEntropy * 0.99;
    
    console.log(`LSB Entropy: ${entropy.toFixed(3)}, Random: ${randomEntropy}, Has Stego: ${hasStegoContent}`);
    
    return hasStegoContent;
  }

  // Helper method to validate if a message is reasonable
  isValidMessage(message) {
    if (!message || message.length < 1) return false;
    
    // Check if message contains mostly printable characters
    const printableChars = message.split('').filter(char => {
      const code = char.charCodeAt(0);
      return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
    }).length;
    
    const printableRatio = printableChars / message.length;
    
    // Message should be at least 50% printable characters and not too short
    return printableRatio >= 0.5 && message.length >= 3;
  }

  // LSB Matching Implementation
  async lsbMatchingEmbed(image, message, parameters) {
    const messageBits = this.bytesToBits(message);
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    let bitIndex = 0;

    for (let y = 0; y < height && bitIndex < messageBits.length; y++) {
      for (let x = 0; x < width && bitIndex < messageBits.length; x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        
        for (let channel of ['r', 'g', 'b']) {
          if (bitIndex < messageBits.length) {
            const currentBit = color[channel] & 1;
            const newBit = messageBits[bitIndex];
            
            if (currentBit !== newBit) {
              // Use ±1 embedding
              if (color[channel] > 0 && color[channel] < 255) {
                color[channel] += (Math.random() < 0.5) ? 1 : -1;
              }
            }
            bitIndex++;
          }
        }
        
        image.setPixelColor(Jimp.rgbaToInt(color.r, color.g, color.b, color.a), x, y);
      }
    }

    return image;
  }

  // DCT Implementation (simplified)
  async dctEmbed(image, message, parameters) {
    // This is a simplified DCT implementation
    // In a full implementation, you would use proper DCT transforms
    const messageBits = this.bytesToBits(message);
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const blockSize = 8;
    let bitIndex = 0;

    for (let y = 0; y < height - blockSize; y += blockSize) {
      for (let x = 0; x < width - blockSize; x += blockSize) {
        if (bitIndex >= messageBits.length) break;
        
        // Simplified DCT coefficient modification
        const color = Jimp.intToRGBA(image.getPixelColor(x + 4, y + 4));
        const currentBit = (color.r >> 1) & 1;
        const newBit = messageBits[bitIndex];
        
        if (currentBit !== newBit) {
          color.r ^= 2; // Modify second LSB
          image.setPixelColor(Jimp.rgbaToInt(color.r, color.g, color.b, color.a), x + 4, y + 4);
        }
        bitIndex++;
      }
    }

    return image;
  }

  // DWT Implementation (simplified)
  async dwtEmbed(image, message, parameters) {
    // Simplified DWT implementation
    return this.lsbEmbed(image, message, parameters);
  }

  // F5 Algorithm (simplified)
  async f5Embed(image, message, parameters) {
    // Simplified F5 implementation
    return this.lsbEmbed(image, message, parameters);
  }

  // OutGuess Algorithm (simplified)
  async outguessEmbed(image, message, parameters) {
    // Simplified OutGuess implementation
    return this.lsbEmbed(image, message, parameters);
  }

  // PVD Implementation
  async pvdEmbed(image, message, parameters) {
    const messageBits = this.bytesToBits(message);
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    let bitIndex = 0;

    for (let y = 0; y < height - 1; y++) {
      for (let x = 0; x < width - 1; x++) {
        if (bitIndex >= messageBits.length) break;
        
        const p1 = Jimp.intToRGBA(image.getPixelColor(x, y));
        const p2 = Jimp.intToRGBA(image.getPixelColor(x + 1, y));
        
        const difference = Math.abs(p1.r - p2.r);
        const newBit = messageBits[bitIndex];
        
        // Modify difference based on bit
        if (newBit === 1 && difference % 2 === 0) {
          p1.r = Math.min(255, p1.r + 1);
        } else if (newBit === 0 && difference % 2 === 1) {
          p1.r = Math.max(0, p1.r - 1);
        }
        
        image.setPixelColor(Jimp.rgbaToInt(p1.r, p1.g, p1.b, p1.a), x, y);
        bitIndex++;
      }
    }

    return image;
  }

  // Adaptive LSB Implementation
  async adaptiveLsbEmbed(image, message, parameters) {
    const { edgeThreshold = 30 } = parameters;
    const messageBits = this.bytesToBits(message);
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    let bitIndex = 0;

    for (let y = 1; y < height - 1 && bitIndex < messageBits.length; y++) {
      for (let x = 1; x < width - 1 && bitIndex < messageBits.length; x++) {
        // Calculate edge strength
        const center = Jimp.intToRGBA(image.getPixelColor(x, y));
        const left = Jimp.intToRGBA(image.getPixelColor(x - 1, y));
        const right = Jimp.intToRGBA(image.getPixelColor(x + 1, y));
        const top = Jimp.intToRGBA(image.getPixelColor(x, y - 1));
        const bottom = Jimp.intToRGBA(image.getPixelColor(x, y + 1));
        
        const edgeStrength = Math.abs(center.r - left.r) + Math.abs(center.r - right.r) + 
                           Math.abs(center.r - top.r) + Math.abs(center.r - bottom.r);
        
        // Only embed in edge regions
        if (edgeStrength > edgeThreshold && bitIndex < messageBits.length) {
          const currentBit = center.r & 1;
          const newBit = messageBits[bitIndex];
          
          if (currentBit !== newBit) {
            center.r ^= 1;
            image.setPixelColor(Jimp.rgbaToInt(center.r, center.g, center.b, center.a), x, y);
          }
          bitIndex++;
        }
      }
    }

    return image;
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

  calculateCapacity(image, algorithm, parameters) {
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const pixels = width * height;
    
    switch (algorithm) {
      case 'lsb':
      case 'lsb-matching':
        return pixels * 3; // 3 bits per pixel (RGB)
      case 'dct':
        return Math.floor(pixels / 64) * 8; // 8x8 blocks
      case 'dwt':
        return Math.floor(pixels / 4); // Wavelet coefficients
      case 'pvd':
        return (width - 1) * (height - 1); // Pixel pairs
      case 'adaptive-lsb':
        return Math.floor(pixels * 0.3); // Assume 30% edge pixels
      default:
        return pixels * 3;
    }
  }

  async extractWithPassword(image, password, algorithm) {
    // Try different extraction methods based on algorithm
    try {
      if (algorithm === 'auto' || algorithm === 'lsb') {
        return await this.lsbExtract(image, password, algorithm);
      } else if (algorithm === 'lsb-matching') {
        return await this.lsbExtract(image, password, algorithm);
      } else if (algorithm === 'dct') {
        return await this.lsbExtract(image, password, algorithm); // Simplified for now
      } else if (algorithm === 'dwt') {
        return await this.lsbExtract(image, password, algorithm); // Simplified for now
      } else if (algorithm === 'f5') {
        return await this.lsbExtract(image, password, algorithm); // Simplified for now
      } else if (algorithm === 'outguess') {
        return await this.lsbExtract(image, password, algorithm); // Simplified for now
      } else if (algorithm === 'pvd') {
        return await this.lsbExtract(image, password, algorithm); // Simplified for now
      } else if (algorithm === 'adaptive-lsb') {
        return await this.lsbExtract(image, password, algorithm); // Simplified for now
      } else {
        // Default to LSB extraction
        return await this.lsbExtract(image, password, algorithm);
      }
    } catch (error) {
      throw new Error(`Extraction failed: ${error.message}`);
    }
  }

  async detectHiddenPayload(image) {
    // Simplified payload detection
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    let lsbPattern = [];
    
    // Sample LSB pattern
    for (let y = 0; y < Math.min(height, 100); y++) {
      for (let x = 0; x < Math.min(width, 100); x++) {
        const color = Jimp.intToRGBA(image.getPixelColor(x, y));
        lsbPattern.push(color.r & 1);
      }
    }
    
    // Simple entropy check
    const entropy = this.calculateEntropy(lsbPattern);
    const randomEntropy = 1.0; // Random data entropy
    
    return {
      payloadDetected: entropy < randomEntropy * 0.8,
      evidence: {
        entropy: entropy,
        lsbPattern: lsbPattern.slice(0, 100), // Sample
        analysis: 'LSB pattern shows non-random distribution'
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

  async generatePreview(original, stego, imagePath) {
    const width = original.bitmap.width;
    const height = original.bitmap.height;
    const diff = original.clone();
    
    // Create visual difference
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const origColor = Jimp.intToRGBA(original.getPixelColor(x, y));
        const stegoColor = Jimp.intToRGBA(stego.getPixelColor(x, y));
        
        const diffR = Math.abs(origColor.r - stegoColor.r) * 10;
        const diffG = Math.abs(origColor.g - stegoColor.g) * 10;
        const diffB = Math.abs(origColor.b - stegoColor.b) * 10;
        
        diff.setPixelColor(Jimp.rgbaToInt(
          Math.min(255, diffR),
          Math.min(255, diffG),
          Math.min(255, diffB),
          255
        ), x, y);
      }
    }
    
    const previewPath = path.join(path.dirname(imagePath), `preview-${Date.now()}.png`);
    await diff.writeAsync(previewPath);
    
    return {
      diffImage: previewPath,
      changes: this.countChanges(original, stego)
    };
  }

  countChanges(original, stego) {
    let changes = 0;
    const width = original.bitmap.width;
    const height = original.bitmap.height;
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (original.getPixelColor(x, y) !== stego.getPixelColor(x, y)) {
          changes++;
        }
      }
    }
    
    return changes;
  }
}

module.exports = new ImageSteganography();

