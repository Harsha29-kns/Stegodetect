const imageLsb = require('../services/steganography/image/lsb');
const audioLsb = require('../services/steganography/audio/lsb');
const audioEcho = require('../services/steganography/audio/echoHiding');
const audioPhase = require('../services/steganography/audio/phaseCoding');
const fs = require('fs');

// UPDATED: This function is now corrected to handle algorithm selection
exports.encodeImage = async (req, res) => {
    const { message, password, stegoAlgorithm, encAlgorithm } = req.body;
    const imagePath = req.file.path;

    if (!message || !password) {
        return res.status(400).json({ error: 'Message and password are required.' });
    }

    try {
        let service;
        // This switch statement correctly selects the service based on the form input
        switch (stegoAlgorithm) {
            case 'lsb':
                service = imageLsb;
                break;
            default:
                // This is the error you were seeing.
                throw new Error('Selected image algorithm not implemented.');
        }

        const outputPath = `uploads/stego_${req.file.originalname}`;
        // The correct service is now used to embed the message
        await service.embedMessage(imagePath, message, password, outputPath, encAlgorithm);
        
        res.download(outputPath, () => {
            fs.unlinkSync(imagePath);
            fs.unlinkSync(outputPath);
        });
    } catch (error) {
        fs.unlinkSync(imagePath);
        res.status(500).json({ error: error.message });
    }
};

// The audio function is already correct
exports.encodeAudio = async (req, res) => {
    const { message, password, stegoAlgorithm, encAlgorithm } = req.body;
    const audioPath = req.file.path;

    if (!message || !password) {
        return res.status(400).json({ error: 'Message and password are required.' });
    }

    try {
        let service;
        switch (stegoAlgorithm) {
            case 'lsb':
                service = audioLsb;
                break;
            case 'echo':
                service = audioEcho;
                break;
            case 'phase':
                service = audioPhase;
                break;
            default:
                throw new Error('Selected audio algorithm is not supported.');
        }

        const outputPath = `uploads/stego_${req.file.originalname}`;
        await service.embedMessage(audioPath, message, password, outputPath, encAlgorithm);

        res.download(outputPath, () => {
            fs.unlinkSync(audioPath);
            fs.unlinkSync(outputPath);
        });
    } catch (error) {
        fs.unlinkSync(audioPath);
        res.status(500).json({ error: error.message });
    }
};