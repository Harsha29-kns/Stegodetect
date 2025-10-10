const fs = require('fs').promises;
const wav = require('node-wav');
const { encrypt, decrypt } = require('../../encryption/crypto');
const fft = require('fft-js').fft;
const ifft = require('fft-js').ifft;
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
    const samples = Array.from(result.channelData[0]);

    // Segment the audio and process each segment
    const segmentSize = 1024;
    let newSamples = [];
    let messageIndex = 0;

    for (let i = 0; i < samples.length; i += segmentSize) {
        if (messageIndex >= binaryMessage.length) {
            newSamples.push(...samples.slice(i, i + segmentSize));
            continue;
        };

        const segment = samples.slice(i, i + segmentSize);
        if(segment.length < segmentSize) {
            newSamples.push(...segment);
            break;
        }

        const phasors = fft(segment);
        const phases = phasors.map(p => Math.atan2(p[1], p[0]));
        
        // Embed one bit per segment for simplicity
        const bit = parseInt(binaryMessage[messageIndex], 2);
        const newPhase = (bit === 0) ? (Math.PI / 2) : (-Math.PI / 2);
        
        // We'll just modify the phase of the first component
        const magnitude = Math.sqrt(phasors[1][0]**2 + phasors[1][1]**2);
        phasors[1] = [magnitude * Math.cos(newPhase), magnitude * Math.sin(newPhase)];

        messageIndex++;

        const modifiedSegment = ifft(phasors);
        newSamples.push(...modifiedSegment.map(s => s[0])); // Take real part
    }
    
    const finalSamples = new Float32Array(newSamples);
    const encodedBuffer = wav.encode([finalSamples], { sampleRate: result.sampleRate, bitDepth: 16 });
    await fs.writeFile(outputPath, encodedBuffer);
};


exports.extractMessage = async (audioPath, password, encAlgorithm) => {
    const buffer = await fs.readFile(audioPath);
    const result = wav.decode(buffer);
    const samples = Array.from(result.channelData[0]);
    let binaryMessage = '';
    const segmentSize = 1024;

    for (let i = 0; i < samples.length; i += segmentSize) {
        const segment = samples.slice(i, i + segmentSize);
         if(segment.length < segmentSize) break;
        
        const phasors = fft(segment);
        const phase = Math.atan2(phasors[1][1], phasors[1][0]);

        if (phase > 0) {
            binaryMessage += '0';
        } else {
            binaryMessage += '1';
        }

        if (binaryMessage.length % 8 === 0) {
            const currentText = binaryToString(binaryMessage);
            if (currentText.includes(MESSAGE_DELIMITER)) {
                const payload = currentText.substring(0, currentText.indexOf(MESSAGE_DELIMITER));
                return decrypt(payload, password, encAlgorithm);
            }
        }
    }

    throw new Error('No hidden message found.');
};