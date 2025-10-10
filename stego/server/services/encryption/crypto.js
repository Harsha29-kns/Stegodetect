const crypto = require('crypto');

// --- Algorithm Configuration ---
// Maps user-friendly names to Node.js crypto standards
const ALGORITHMS = {
    'aes-256-cbc': { name: 'aes-256-cbc', keyLength: 32, ivLength: 16 },
    'aes-128-cbc': { name: 'aes-128-cbc', keyLength: 16, ivLength: 16 },
    'des-ede3-cbc': { name: 'des-ede3-cbc', keyLength: 24, ivLength: 8 }, // Triple DES
    // Blowfish can be added but requires a different key handling method
    // 'bf-cbc': { name: 'bf-cbc', keyLength: 56, ivLength: 8 }, 
};

/**
 * Encrypts text using a password and a specified algorithm.
 * @param {string} text The plaintext message.
 * @param {string} password The user's password.
 * @param {string} algorithmName The name of the algorithm from ALGORITHMS map.
 * @returns {string} Hex-encoded IV + encrypted message.
 */
exports.encrypt = (text, password, algorithmName = 'aes-256-cbc') => {
    const config = ALGORITHMS[algorithmName];
    if (!config) {
        throw new Error(`Unsupported encryption algorithm: ${algorithmName}`);
    }

    const key = crypto.scryptSync(password, 'salt', config.keyLength);
    const iv = crypto.randomBytes(config.ivLength);

    const cipher = crypto.createCipheriv(config.name, key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return iv.toString('hex') + encrypted;
};

/**
 * Decrypts text using a password and a specified algorithm.
 * @param {string} encryptedText The hex-encoded IV + message.
 * @param {string} password The user's password.
 * @param {string} algorithmName The name of the algorithm from ALGORITHMS map.
 * @returns {string} The original plaintext message.
 */
exports.decrypt = (encryptedText, password, algorithmName = 'aes-256-cbc') => {
    const config = ALGORITHMS[algorithmName];
    if (!config) {
        throw new Error(`Unsupported encryption algorithm: ${algorithmName}`);
    }

    const key = crypto.scryptSync(password, 'salt', config.keyLength);
    const iv = Buffer.from(encryptedText.slice(0, config.ivLength * 2), 'hex');
    const encrypted = encryptedText.slice(config.ivLength * 2);

    const decipher = crypto.createDecipheriv(config.name, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
};