const fs = require('fs').promises;
const wav = require('node-wav');
const { encrypt, decrypt } = require('../../encryption/crypto');

const MESSAGE_DELIMITER = '$$STEGO$$';

// Internal function to extract the raw (potentially encrypted) payload from audio
const extractRawPayload = async (audioPath) => {
    const buffer = await fs.readFile(audioPath);
    const result = wav.decode(buffer);
    const samples = result.channelData[0];
    let binaryMessage = '';

    for (let i = 0; i < samples.length; i++) {
        const sampleAsInt = Math.round(samples[i] * 32767);
        binaryMessage += sampleAsInt & 1;
        if ((i + 1) % 8 === 0 && binaryToString(binaryMessage).includes(MESSAGE_DELIMITER)) {
            break;
        }
    }

    const extractedText = binaryToString(binaryMessage);
    const delimiterIndex = extractedText.indexOf(MESSAGE_DELIMITER);

    if (delimiterIndex === -1) {
        return { hasData: false, payload: null };
    }
    return { hasData: true, payload: extractedText.substring(0, delimiterIndex) };
};

// Main extraction function for single password
exports.extractMessage = async (audioPath, password,encAlgorithm) => {
    const { hasData, payload } = await extractRawPayload(audioPath);
    if (!hasData) throw new Error('No hidden message found.');
    try {
        return decrypt(payload, password,encAlgorithm);
    } catch (e) {
        throw new Error('Wrong password or corrupted data.');
    }
    
};

// New function to support wordlist attacks for audio
exports.checkAndDecryptWithWordlist = async (audioPath, passwords,encAlgorithm) => {
    const { hasData, payload } = await extractRawPayload(audioPath);
    if (!hasData) {
        return { success: false, reason: 'No hidden data detected.' };
    }
    for (const password of passwords) {
        if (!password) continue;
        try {
            const decryptedMessage = decrypt(payload, password.trim(),encAlgorithm);
            return { success: true, message: decryptedMessage, password: password.trim() };
        } catch (e) {
            continue;
        }
    }
    return { success: false, reason: 'Password not found in wordlist, but hidden data is present.' };
};

// --- Helper and Embed Functions ---
exports.embedMessage = async (audioPath, message, password, outputPath, encAlgorithm) => {
    const encryptedMessage = encrypt(message, password,encAlgorithm);
    const binaryMessage = stringToBinary(encryptedMessage + MESSAGE_DELIMITER);
    const buffer = await fs.readFile(audioPath);
    const result = wav.decode(buffer);
    const samples = result.channelData[0];
    if (binaryMessage.length > samples.length) throw new Error('Message is too large for the audio file.');
    for (let i = 0; i < binaryMessage.length; i++) {
        const sampleAsInt = Math.round(samples[i] * 32767);
        const bit = parseInt(binaryMessage[i], 2);
        const newSampleAsInt = (sampleAsInt & 0xFFFE) | bit;
        samples[i] = newSampleAsInt / 32767.0;
    }
    const encodedBuffer = wav.encode(result.channelData, { sampleRate: result.sampleRate, bitDepth: 16 });
    await fs.writeFile(outputPath, encodedBuffer);
};
const stringToBinary = (str) => str.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
const binaryToString = (binary) => {
    const chars = binary.match(/.{1,8}/g) || [];
    return chars.map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
};