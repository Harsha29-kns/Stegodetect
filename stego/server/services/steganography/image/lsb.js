const Jimp = require('jimp');
const { encrypt, decrypt } = require('../../encryption/crypto');

const MESSAGE_DELIMITER = '$$STEGO$$';

// --- DECODING FUNCTIONS (Your code here was correct) ---

const extractRawPayload = async (imagePath) => {
    const image = await Jimp.read(imagePath);
    let binaryMessage = '';
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
        for (let i = 0; i < 3; i++) {
            binaryMessage += this.bitmap.data[idx + i] & 1;
        }
    });
    const extractedText = binaryToString(binaryMessage);
    const delimiterIndex = extractedText.indexOf(MESSAGE_DELIMITER);
    if (delimiterIndex === -1) {
        return { hasData: false, payload: null };
    }
    return { hasData: true, payload: extractedText.substring(0, delimiterIndex) };
};

exports.extractMessage = async (imagePath, password, encAlgorithm) => {
    const { hasData, payload } = await extractRawPayload(imagePath);
    if (!hasData) {
        throw new Error('No hidden message found.');
    }
    try {
        const decryptedMessage = decrypt(payload, password, encAlgorithm);
        return decryptedMessage;
    } catch (e) {
        throw new Error('Wrong password or corrupted data.');
    }
};

exports.checkAndDecryptWithWordlist = async (imagePath, passwords, encAlgorithm) => {
    const { hasData, payload } = await extractRawPayload(imagePath);
    if (!hasData) {
        return { success: false, reason: 'No hidden data detected.' };
    }
    for (const password of passwords) {
        if (!password) continue;
        try {
            const decryptedMessage = decrypt(payload, password.trim(), encAlgorithm);
            return { success: true, message: decryptedMessage, password: password.trim() };
        } catch (e) {
            continue;
        }
    }
    return { success: false, reason: 'Password not found in wordlist, but hidden data is present.' };
};


// --- ENCODING FUNCTION (This is the corrected part) ---

// FIXED: Added encAlgorithm to the function signature
exports.embedMessage = async (imagePath, message, password, outputPath, encAlgorithm) => {
    // FIXED: Passed encAlgorithm to the encrypt function
    const encryptedMessage = encrypt(message, password, encAlgorithm);
    const image = await Jimp.read(imagePath);
    const binaryMessage = stringToBinary(encryptedMessage + MESSAGE_DELIMITER);
    let messageIndex = 0;
    const { width, height } = image.bitmap;
    if (binaryMessage.length > width * height * 3) {
        throw new Error('Message is too large for the image capacity.');
    }
    image.scan(0, 0, width, height, function (x, y, idx) {
        for (let i = 0; i < 3; i++) {
            if (messageIndex < binaryMessage.length) {
                this.bitmap.data[idx + i] = (this.bitmap.data[idx + i] & 254) | parseInt(binaryMessage[messageIndex], 2);
                messageIndex++;
            }
        }
    });
    await image.writeAsync(outputPath);
};

// --- HELPER FUNCTIONS (Unchanged) ---

const stringToBinary = (str) => str.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
const binaryToString = (binary) => {
    const chars = binary.match(/.{1,8}/g) || [];
    return chars.map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
};