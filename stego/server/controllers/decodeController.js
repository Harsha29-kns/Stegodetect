const imageLsb = require('../services/steganography/image/lsb');
const audioLsb = require('../services/steganography/audio/lsb');
const detector = require('../services/steganalysis/detector');
const fs = require('fs');
const path = require('path'); // Import the path module

// Generic handler for both image and audio decoding
const handleDecodeRequest = async (req, res, fileType) => {
    // UPDATED: Get the stegoFile from req.file instead of req.files
    const stegoFile = req.file;
    // UPDATED: Get attackType from the request body
    const { password, attackType } = req.body;

    // Define the path to the fixed wordlist
    const wordlistPath = path.join(__dirname, '..', 'wordlists', 'common-passwords.txt');

    const service = fileType === 'image' ? imageLsb : audioLsb;
    const detectionFn = fileType === 'image' ? detector.detectLsbInPng : detector.detectLsbInWav;

    try {
        const detectionReport = await detectionFn(stegoFile.path);

        // UPDATED: Check the attackType instead of looking for a file
        if (attackType === 'wordlist') {
            // WORDLIST ATTACK
            const wordlistContent = fs.readFileSync(wordlistPath, 'utf-8');
            const passwords = wordlistContent.split(/\r?\n/);
            const result = await service.checkAndDecryptWithWordlist(stegoFile.path, passwords);

            if (result.success) {
                res.json({ success: true, message: result.message, password: result.password, detectionReport });
            } else {
                res.status(400).json({ success: false, error: result.reason, detectionReport });
            }
        } else if (attackType === 'manual' && password) {
            // MANUAL PASSWORD
            const extractedMessage = await service.extractMessage(stegoFile.path, password);
            res.json({ success: true, message: extractedMessage, detectionReport });
        } else {
            res.status(400).json({ success: false, error: 'No password provided for manual attack.' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    } finally {
        fs.unlinkSync(stegoFile.path);
    }
};

exports.decodeImage = (req, res) => handleDecodeRequest(req, res, 'image');
exports.decodeAudio = (req, res) => handleDecodeRequest(req, res, 'audio');