const express = require('express');
const multer = require('multer');
const encodeController = require('../controllers/encodeController');

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

router.post('/image', upload.single('coverFile'), encodeController.encodeImage);
router.post('/audio', upload.single('coverFile'), encodeController.encodeAudio); // New route

module.exports = router;