const fs = require('fs');
const path = require('path');
const detector = require('../services/steganalysis/detector');

// --- Import all algorithm services ---
const imageLsb = require('../services/steganography/image/lsb');
const imageDct = require('../services/steganography/image/dct');
const imagePvd = require('../services/steganography/image/pvd');
const imageDwt = require('../services/steganography/image/dwt');
const audioLsb = require('../services/steganography/audio/lsb');

// --- Create a map of algorithms to their services ---
const IMAGE_ALGORITHMS = {
    'LSB': { service: imageLsb, detector: detector.detectLsbInPng },
    'DCT': { service: imageDct, detector: detector.detectDctInPng },
    'PVD': { service: imagePvd, detector: detector.detectPvdInPng },
    'DWT': { service: imageDwt, detector: detector.detectDwtInPng },
};

const AUDIO_ALGORITHMS = {
    'LSB': { service: audioLsb, detector: detector.detectLsbInWav },
};

// Generic handler for both image and audio decoding
const handleDecodeRequest = async (req, res, fileType) => {
    const stegoFile = req.file;
    if (!stegoFile) {
        return res.status(400).json({ success: false, error: 'No file uploaded.' });
    }

    const { password, attackType } = req.body;
    const wordlistPath = path.join(__dirname, '..', 'wordlists', 'common-passwords.txt');
    
    const algorithmMap = fileType === 'image' ? IMAGE_ALGORITHMS : AUDIO_ALGORITHMS;

    try {
        for (const [algoName, { service, detector: detectFn }] of Object.entries(algorithmMap)) {
            try {
                // We will try each algorithm sequentially.
                // The first one that succeeds will return the result.
                const detectionReport = await detectFn(stegoFile.path, algoName);

                if (attackType === 'wordlist') {
                    const wordlistContent = fs.readFileSync(wordlistPath, 'utf-8');
                    const passwords = wordlistContent.split(/\r?\n/);
                    const result = await service.checkAndDecryptWithWordlist(stegoFile.path, passwords);

                    if (result.success) {
                        return res.json({ success: true, message: result.message, password: result.password, detectionReport });
                    }
                    // Don't throw error if wordlist fails, just continue to next algorithm
                    if (result.reason.includes('Password not found')) {
                         // This is a special case where we found data but no password. We should inform the user.
                        return res.status(400).json({ success: false, error: result.reason, detectionReport });
                    }

                } else if (attackType === 'manual' && password) {
                    const extractedMessage = await service.extractMessage(stegoFile.path, password);
                    // If we get here, it means extraction was successful
                    return res.json({ success: true, message: extractedMessage, detectionReport });
                } else if (attackType === 'manual' && !password) {
                     return res.status(400).json({ success: false, error: 'No password provided for manual attack.', detectionReport });
                }
            } catch (error) {
                // This error means the current algorithm failed to find a message.
                // We log it and continue to the next algorithm in the loop.
                console.log(`Algorithm ${algoName} failed: ${error.message}`);
                if (error.message.includes('Wrong password')) {
                    // If it's a password error, we should stop and tell the user.
                    const detectionReport = await detectFn(stegoFile.path, algoName);
                    return res.status(400).json({ success: false, error: error.message, detectionReport });
                }
            }
        }
        
        // If the loop finishes without any algorithm succeeding, then no data was found.
        const finalReport = await detector.detectLsbInPng(stegoFile.path); // Default report
        res.status(400).json({ success: false, error: 'No hidden message detected with any available algorithm.', detectionReport: finalReport });

    } catch (error) {
        // This catches broader server errors
        res.status(500).json({ success: false, error: error.message });
    } finally {
        fs.unlinkSync(stegoFile.path); // Clean up the uploaded file
    }
};

exports.decodeImage = (req, res) => handleDecodeRequest(req, res, 'image');
exports.decodeAudio = (req, res) => handleDecodeRequest(req, res, 'audio');