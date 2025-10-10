const express = require('express');
const multer = require('multer');
const decodeController = require('../controllers/decodeController');

const router = express.Router();
// UPDATED: We only need to handle a single file upload now.
const upload = multer({ dest: 'uploads/' });

router.post('/image', upload.single('stegoFile'), decodeController.decodeImage);
router.post('/audio', upload.single('stegoFile'), decodeController.decodeAudio);

module.exports = router;