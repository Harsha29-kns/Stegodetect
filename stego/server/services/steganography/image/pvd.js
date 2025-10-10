const Jimp = require('jimp');
const { encrypt, decrypt } = require('../../encryption/crypto');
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
    let scanCompleted = false;

    image.scan(0, 0, image.bitmap.width - 1, image.bitmap.height, function (x, y, idx) {
        if (x % 2 !== 0 || scanCompleted) return;

        const pixel1 = Jimp.intToRGBA(this.getPixelColor(x, y));
        const pixel2 = Jimp.intToRGBA(this.getPixelColor(x + 1, y));
        
        const diff = Math.abs(pixel1.r - pixel2.r);
        const extractedValue = diff % 4;
        binaryMessage += extractedValue.toString(2).padStart(2, '0');
        
        if (binaryMessage.length % 8 === 0) {
            if (binaryToString(binaryMessage).includes(MESSAGE_DELIMITER)) {
                scanCompleted = true; // Stop the scan
            }
        }
    });

    const fullText = binaryToString(binaryMessage);
    if (fullText.includes(MESSAGE_DELIMITER)) {
        const delimiterIndex = fullText.indexOf(MESSAGE_DELIMITER);
        return { hasData: true, payload: fullText.substring(0, delimiterIndex) };
    }

    return { hasData: false, payload: null };
};

exports.embedMessage = async (imagePath, message, password, outputPath, encAlgorithm) => {
    const encryptedMessage = encrypt(message, password, encAlgorithm);
    const binaryMessage = stringToBinary(encryptedMessage + MESSAGE_DELIMITER);
    const image = await Jimp.read(imagePath);
    let messageIndex = 0;
    image.scan(0, 0, image.bitmap.width - 1, image.bitmap.height, function (x, y, idx) {
        if (x % 2 !== 0 || messageIndex >= binaryMessage.length) return;
        const pixel1 = Jimp.intToRGBA(this.getPixelColor(x, y));
        const pixel2 = Jimp.intToRGBA(this.getPixelColor(x + 1, y));
        const diff = Math.abs(pixel1.r - pixel2.r);
        if (messageIndex < binaryMessage.length - 1) {
            const bitsToEmbed = binaryMessage.substring(messageIndex, messageIndex + 2);
            const valueToEmbed = parseInt(bitsToEmbed, 2);
            let newPixel1R = pixel1.r;
            let newPixel2R = pixel2.r;
            const newDiff = (Math.floor(diff / 4) * 4) + valueToEmbed;
            if (pixel1.r >= pixel2.r) {
                newPixel1R = pixel2.r + newDiff;
            } else {
                newPixel2R = pixel1.r + newDiff;
            }
            newPixel1R = Math.max(0, Math.min(255, newPixel1R));
            newPixel2R = Math.max(0, Math.min(255, newPixel2R));
            this.setPixelColor(Jimp.rgbaToInt(newPixel1R, pixel1.g, pixel1.b, 255), x, y);
            this.setPixelColor(Jimp.rgbaToInt(newPixel2R, pixel2.g, pixel2.b, 255), x + 1, y);
            messageIndex += 2;
        }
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