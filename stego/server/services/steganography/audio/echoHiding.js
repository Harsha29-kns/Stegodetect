const fs = require('fs').promises;
const wav = require('node-wav');
const { encrypt, decrypt } = require('../../encryption/crypto');
const MESSAGE_DELIMITER = '$$STEGO$$';

const stringToBinary = (str) => str.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
const binaryToString = (binary) => {
    const chars = binary.match(/.{1,8}/g) || [];
    return chars.map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
};

exports.embedMessage = async (audioPath, message, password, outputPath, encAlgorithm) => {
    const encryptedMessage = encrypt(message, password, encAlgorithm);
    const binaryMessage = stringToBinary(encryptedMessage + MESSAGE_DELIMITER);

    const buffer = await fs.readFile(audioPath);
    const result = wav.decode(buffer);
    const samples = result.channelData[0];
    const sampleRate = result.sampleRate;

    const delay0 = Math.round(0.01 * sampleRate); // Delay for '0'
    const delay1 = Math.round(0.02 * sampleRate); // Delay for '1'

    let newSamples = new Float32Array(samples.length + delay1 * binaryMessage.length);

    let currentIndex = 0;
    for (let i = 0; i < binaryMessage.length; i++) {
        const bit = binaryMessage[i];
        const delay = (bit === '0') ? delay0 : delay1;

        // Create an echo
        for (let j = 0; j < samples.length; j++) {
            if (j + delay < newSamples.length) {
                newSamples[j + delay] += 0.2 * samples[j]; // Add a faint echo
            }
        }
        currentIndex += samples.length;
    }
    
    // Mix original signal with the new echo signal
    for(let i=0; i<samples.length; i++) {
        newSamples[i] += samples[i];
    }


    const encodedBuffer = wav.encode([newSamples], { sampleRate: result.sampleRate, bitDepth: 16 });
    await fs.writeFile(outputPath, encodedBuffer);
};


exports.extractMessage = async (audioPath, password, encAlgorithm) => {
     throw new Error('Echo Hiding extraction is complex and not reliably implemented in this simplified version.');
};