const crypto = require('crypto');
const forge = require('node-forge');

class Encryption {
  constructor() {
    this.algorithms = {
      'aes-256-gcm': this.aes256GcmEncrypt.bind(this),
      'chacha20-poly1305': this.chacha20Poly1305Encrypt.bind(this),
      'aes-ctr-hmac': this.aesCtrHmacEncrypt.bind(this),
      'rsa-oaep': this.rsaOaepEncrypt.bind(this),
      'hybrid': this.hybridEncrypt.bind(this)
    };
  }

  async encrypt(data, password, algorithm = 'aes-256-gcm') {
    try {
      const encryptFunction = this.algorithms[algorithm];
      if (!encryptFunction) {
        throw new Error(`Unknown encryption algorithm: ${algorithm}`);
      }

      return await encryptFunction(data, password);
    } catch (error) {
      throw new Error(`Encryption failed: ${error.message}`);
    }
  }

  async decrypt(encryptedData, password, algorithm = 'aes-256-gcm') {
    try {
      if (algorithm === 'auto') {
        return await this.autoDecrypt(encryptedData, password);
      }
      const decryptFunction = this.getDecryptFunction(algorithm);
      if (!decryptFunction) {
        throw new Error(`Unknown decryption algorithm: ${algorithm}`);
      }

      return await decryptFunction(encryptedData, password);
    } catch (error) {
      throw new Error(`Decryption failed: ${error.message}`);
    }
  }

  async autoDecrypt(encryptedData, password) {
    const candidates = ['aes-256-gcm', 'chacha20-poly1305', 'aes-ctr-hmac'];
    let lastErr = null;
    for (const alg of candidates) {
      try {
        const fn = this.getDecryptFunction(alg);
        if (!fn) continue;
        return await fn(encryptedData, password);
      } catch (err) {
        lastErr = err;
        continue;
      }
    }
    throw new Error(lastErr?.message || 'Unable to decrypt with known algorithms');
  }

  // AES-256-GCM Implementation
  async aes256GcmEncrypt(data, password) {
    const salt = crypto.randomBytes(16);
    const key = this.deriveKeyWithSalt(password, salt, 32);
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from('steganography', 'utf8'));
    
    let encrypted = cipher.update(data);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    const authTag = cipher.getAuthTag();
    
    return Buffer.concat([salt, iv, authTag, encrypted]);
  }

  async aes256GcmDecrypt(encryptedData, password) {
    const salt = encryptedData.slice(0, 16);
    const iv = encryptedData.slice(16, 28);
    const authTag = encryptedData.slice(28, 44);
    const encrypted = encryptedData.slice(44);
    
    const key = this.deriveKeyWithSalt(password, salt, 32);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(Buffer.from('steganography', 'utf8'));
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    
    return decrypted;
  }

  // ChaCha20-Poly1305 Implementation
  async chacha20Poly1305Encrypt(data, password) {
    const key = this.deriveKey(password, 32);
    const nonce = crypto.randomBytes(12);
    
    // Use ChaCha20-Poly1305 (simplified implementation)
    const cipher = crypto.createCipheriv('chacha20-poly1305', key, nonce);
    cipher.setAAD(Buffer.from('steganography', 'utf8'));
    
    let encrypted = cipher.update(data);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    const authTag = cipher.getAuthTag();
    
    return Buffer.concat([nonce, authTag, encrypted]);
  }

  async chacha20Poly1305Decrypt(encryptedData, password) {
    const key = this.deriveKey(password, 32);
    const nonce = encryptedData.slice(0, 12);
    const authTag = encryptedData.slice(12, 28);
    const encrypted = encryptedData.slice(28);
    
    const decipher = crypto.createDecipheriv('chacha20-poly1305', key, nonce);
    decipher.setAAD(Buffer.from('steganography', 'utf8'));
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    
    return decrypted;
  }

  // AES-CTR + HMAC Implementation
  async aesCtrHmacEncrypt(data, password) {
    const key = this.deriveKey(password, 32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-ctr', key, iv);
    
    let encrypted = cipher.update(data);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    
    // Generate HMAC
    const hmac = crypto.createHmac('sha256', key);
    hmac.update(encrypted);
    const hmacDigest = hmac.digest();
    
    return Buffer.concat([iv, hmacDigest, encrypted]);
  }

  async aesCtrHmacDecrypt(encryptedData, password) {
    const key = this.deriveKey(password, 32);
    const iv = encryptedData.slice(0, 16);
    const hmacDigest = encryptedData.slice(16, 48);
    const encrypted = encryptedData.slice(48);
    
    // Verify HMAC
    const hmac = crypto.createHmac('sha256', key);
    hmac.update(encrypted);
    const calculatedHmac = hmac.digest();
    
    if (!crypto.timingSafeEqual(hmacDigest, calculatedHmac)) {
      throw new Error('HMAC verification failed');
    }
    
    const decipher = crypto.createDecipheriv('aes-256-ctr', key, iv);
    
    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    
    return decrypted;
  }

  // RSA-OAEP Implementation
  async rsaOaepEncrypt(data, password) {
    // Generate RSA key pair (in practice, you'd use existing keys)
    const keyPair = forge.pki.rsa.generateKeyPair(2048);
    const publicKey = keyPair.publicKey;
    
    // Encrypt with RSA-OAEP
    const encrypted = publicKey.encrypt(data, 'RSA-OAEP');
    
    return Buffer.from(encrypted, 'binary');
  }

  async rsaOaepDecrypt(encryptedData, password) {
    // This would require the private key
    throw new Error('RSA decryption requires private key');
  }

  // Hybrid Encryption (RSA + AES)
  async hybridEncrypt(data, password) {
    // Generate RSA key pair
    const keyPair = forge.pki.rsa.generateKeyPair(2048);
    const publicKey = keyPair.publicKey;
    const privateKey = keyPair.privateKey;
    
    // Generate random AES key
    const aesKey = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);
    
    // Encrypt data with AES
    const cipher = crypto.createCipheriv('aes-256-cbc', aesKey, iv);
    
    let encrypted = cipher.update(data);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    
    // Encrypt AES key with RSA
    const encryptedAesKey = publicKey.encrypt(aesKey, 'RSA-OAEP');
    
    return Buffer.concat([
      Buffer.from(encryptedAesKey, 'binary'),
      iv,
      encrypted
    ]);
  }

  async hybridDecrypt(encryptedData, password) {
    // This would require the private key
    throw new Error('Hybrid decryption requires private key');
  }

  // Key derivation function
  deriveKey(password, keyLength) {
    const salt = crypto.randomBytes(16);
    const key = crypto.pbkdf2Sync(password, salt, 100000, keyLength, 'sha256');
    return key;
  }

  // Key derivation function with specific salt
  deriveKeyWithSalt(password, salt, keyLength) {
    const key = crypto.pbkdf2Sync(password, salt, 100000, keyLength, 'sha256');
    return key;
  }

  // Get decryption function
  getDecryptFunction(algorithm) {
    const decryptFunctions = {
      'aes-256-gcm': this.aes256GcmDecrypt.bind(this),
      'chacha20-poly1305': this.chacha20Poly1305Decrypt.bind(this),
      'aes-ctr-hmac': this.aesCtrHmacDecrypt.bind(this),
      'rsa-oaep': this.rsaOaepDecrypt.bind(this),
      'hybrid': this.hybridDecrypt.bind(this)
    };
    
    return decryptFunctions[algorithm];
  }

  // Generate random key
  generateRandomKey(length = 32) {
    return crypto.randomBytes(length);
  }

  // Hash function
  hash(data, algorithm = 'sha256') {
    return crypto.createHash(algorithm).update(data).digest();
  }

  // Generate HMAC
  generateHMAC(data, key, algorithm = 'sha256') {
    return crypto.createHmac(algorithm, key).update(data).digest();
  }

  // Verify HMAC
  verifyHMAC(data, key, hmac, algorithm = 'sha256') {
    const calculatedHmac = this.generateHMAC(data, key, algorithm);
    return crypto.timingSafeEqual(hmac, calculatedHmac);
  }
}

module.exports = new Encryption();

