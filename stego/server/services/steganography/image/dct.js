const Jimp = require('jimp');
const { encrypt, decrypt } = require('../../encryption/crypto');
const { DCT, IDCT } = require('dct2');
const MESSAGE_DELIMITER = '$$STEGO$$';

const stringToBinary = (str) => str.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
const binaryToString = (binary) => {
    const chars = binary.match(/.{1,8}/g) || [];
    return chars.map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
};

// --- OPTIMIZED: Extracts the raw payload once ---
const extractRawPayload = async (imagePath) => {
    const image = await Jimp.read(imagePath);
    let binaryMessage = '';
    const { width, height } = image.bitmap;

    for (let y = 0; y < height - (height % 8); y += 8) {
        for (let x = 0; x < width - (width % 8); x += 8) {
            const block = Array(8).fill(0).map(() => Array(8).fill(0));
            for (let j = 0; j < 8; j++) {
                for (let i = 0; i < 8; i++) {
                    block[j][i] = Jimp.intToRGBA(image.getPixelColor(x + i, y + j)).r;
                }
            }

            const dctCoefficients = DCT(block);
            const bit = Math.round(dctCoefficients[4][4]) & 1;
            binaryMessage += bit;
            
            if (binaryMessage.length % 8 === 0 && binaryToString(binaryMessage).includes(MESSAGE_DELIMITER)) {
                const extractedText = binaryToString(binaryMessage);
                const delimiterIndex = extractedText.indexOf(MESSAGE_DELIMITER);
                return { hasData: true, payload: extractedText.substring(0, delimiterIndex) };
            }
        }
    }
    return { hasData: false, payload: null };
};

exports.embedMessage = async (imagePath, message, password, outputPath, encAlgorithm) => {
    const encryptedMessage = encrypt(message, password, encAlgorithm);
    const binaryMessage = stringToBinary(encryptedMessage + MESSAGE_DELIMITER);
    const image = await Jimp.read(imagePath);
    let messageIndex = 0;
    const { width, height } = image.bitmap;
    if (binaryMessage.length > (width * height) / 64) {
        throw new Error('Message is too large for the image capacity with DCT.');
    }
    for (let y = 0; y < height - (height % 8); y += 8) {
        for (let x = 0; x < width - (width % 8); x += 8) {
            if (messageIndex >= binaryMessage.length) break;
            const block = Array(8).fill(0).map(() => Array(8).fill(0));
            for (let j = 0; j < 8; j++) {
                for (let i = 0; i < 8; i++) {
                    block[j][i] = Jimp.intToRGBA(image.getPixelColor(x + i, y + j)).r;
                }
            }
            const dctCoefficients = DCT(block);
            const bit = parseInt(binaryMessage[messageIndex], 2);
            dctCoefficients[4][4] = (Math.floor(dctCoefficients[4][4]) & 0xFFFE) | bit;
            messageIndex++;
            const idctBlock = IDCT(dctCoefficients);
            for (let j = 0; j < 8; j++) {
                for (let i = 0; i < 8; i++) {
                    const pixel = Jimp.intToRGBA(image.getPixelColor(x + i, y + j));
                    const newRed = Math.max(0, Math.min(255, Math.round(idctBlock[j][i])));
                    const newColor = Jimp.rgbaToInt(newRed, pixel.g, pixel.b, pixel.a);
                    image.setPixelColor(newColor, x + i, y + j);
                }
            }
        }
        if (messageIndex >= binaryMessage.length) break;
    }
    await image.writeAsync(outputPath);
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