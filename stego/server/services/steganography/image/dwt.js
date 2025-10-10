const Jimp = require('jimp');
const { encrypt, decrypt } = require('../../encryption/crypto');
const { dwt, idwt } = require('discrete-wavelets');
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

    let redChannel = [];
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
        redChannel.push(this.bitmap.data[idx]);
    });

    let coeffs = dwt(redChannel, 'haar');
    let [_, detail] = coeffs;

    for (let i = 0; i < detail.length; i++) {
        const bit = Math.round(detail[i]) & 1;
        binaryMessage += bit;

        if (binaryMessage.length % 8 === 0) {
            const currentText = binaryToString(binaryMessage);
            if (currentText.includes(MESSAGE_DELIMITER)) {
                const delimiterIndex = currentText.indexOf(MESSAGE_DELIMITER);
                return { hasData: true, payload: currentText.substring(0, delimiterIndex) };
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
    let redChannel = [];
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
        redChannel.push(this.bitmap.data[idx]);
    });
    let coeffs = dwt(redChannel, 'haar');
    let [approx, detail] = coeffs;
    for (let i = 0; i < detail.length; i++) {
        if (messageIndex < binaryMessage.length) {
            const bit = parseInt(binaryMessage[messageIndex], 2);
            detail[i] = (Math.floor(detail[i]) & 0xFFFE) | bit;
            messageIndex++;
        } else {
            break;
        }
    }
    let reconstructed = idwt(approx, detail, 'haar');
    let pixelIndex = 0;
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
        if(reconstructed[pixelIndex] !== undefined){
            this.bitmap.data[idx] = Math.max(0, Math.min(255, Math.round(reconstructed[pixelIndex])));
        }
        pixelIndex++;
    });
    await image.writeAsync(outputPath);
};

exports.extractMessage = async (imagePath, password, encAlgorithm) => {
    const { hasData, payload } = await extractRawPayload(imagePath);
    if (!hasData) {
        throw new Error('No hidden message found.');
    }
    try {
        return decrypt(payload, password, encAlgorithm);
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