const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

// Import steganography modules
const imageStego = require('./modules/imageStego');
const audioStego = require('./modules/audioStego');
const encryption = require('./modules/encryption');
const detection = require('./modules/detection');
const forensic = require('./modules/forensic');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy for rate limiting
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Create upload directories
const uploadDir = path.join(__dirname, 'uploads');
const tempDir = path.join(__dirname, 'temp');
fs.ensureDirSync(uploadDir);
fs.ensureDirSync(tempDir);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

// File cleanup middleware
const cleanupFiles = (req, res, next) => {
  const originalSend = res.send;
  res.send = function(data) {
    // Schedule cleanup after response
    setTimeout(() => {
      if (req.file && req.file.path) {
        fs.remove(req.file.path).catch(console.error);
      }
      if (req.files) {
        req.files.forEach(file => {
          if (file.path) {
            fs.remove(file.path).catch(console.error);
          }
        });
      }
    }, 24 * 60 * 60 * 1000); // 24 hours
    originalSend.call(this, data);
  };
  next();
};

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Dashboard statistics
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const uploadDir = path.join(__dirname, 'uploads');
    const files = await fs.readdir(uploadDir);
    
    // Count different file types
    const imageFiles = files.filter(file => /\.(jpg|jpeg|png|bmp|gif)$/i.test(file));
    const audioFiles = files.filter(file => /\.(wav|mp3|flac|ogg)$/i.test(file));
    const stegoFiles = files.filter(file => file.startsWith('stego-'));
    const previewFiles = files.filter(file => file.startsWith('preview-'));
    
    // Calculate detection accuracy (mock for now)
    const totalAnalyses = files.length;
    const successfulDetections = Math.floor(totalAnalyses * 0.85); // 85% mock accuracy
    const detectionAccuracy = totalAnalyses > 0 ? Math.round((successfulDetections / totalAnalyses) * 100) : 0;
    
    // Security alerts (mock for now)
    const securityAlerts = Math.floor(Math.random() * 5); // 0-4 alerts
    
    const stats = {
      imagesProcessed: imageFiles.length,
      audioFilesAnalyzed: audioFiles.length,
      detectionAccuracy: `${detectionAccuracy}%`,
      securityAlerts: securityAlerts,
      totalFiles: files.length,
      stegoFiles: stegoFiles.length,
      previewFiles: previewFiles.length,
      lastUpdated: new Date().toISOString()
    };
    
    res.json(stats);
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to get dashboard statistics' });
  }
});

// Recent activity endpoint
app.get('/api/dashboard/activity', async (req, res) => {
  try {
    const uploadDir = path.join(__dirname, 'uploads');
    const files = await fs.readdir(uploadDir);
    
    // Get recent files with timestamps
    const recentFiles = [];
    for (const file of files.slice(-10)) { // Last 10 files
      const filePath = path.join(uploadDir, file);
      const stats = await fs.stat(filePath);
      recentFiles.push({
        name: file,
        timestamp: stats.mtime,
        type: /\.(jpg|jpeg|png|bmp|gif)$/i.test(file) ? 'image' : 
              /\.(wav|mp3|flac|ogg)$/i.test(file) ? 'audio' : 'other'
      });
    }
    
    // Sort by timestamp (newest first)
    recentFiles.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Format activity items
    const activities = recentFiles.slice(0, 5).map(file => {
      const timeAgo = getTimeAgo(file.timestamp);
      const action = file.name.startsWith('stego-') ? 'Steganography applied to' :
                    file.name.startsWith('preview-') ? 'Analysis completed for' :
                    'File uploaded:';
      
      return {
        icon: file.type === 'image' ? 'Image' : file.type === 'audio' ? 'Music' : 'File',
        color: file.type === 'image' ? '#3b82f6' : file.type === 'audio' ? '#8b5cf6' : '#10b981',
        text: `${action} ${file.name}`,
        time: timeAgo
      };
    });
    
    res.json(activities);
  } catch (error) {
    console.error('Dashboard activity error:', error);
    res.status(500).json({ error: 'Failed to get recent activity' });
  }
});

// Helper function for time ago
function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}

// Download endpoint
app.get('/api/download/*', (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params[0]);
    
    // Security check - ensure file is within uploads directory
    const fullPath = path.resolve(filePath);
    const uploadsPath = path.resolve(uploadDir);
    
    if (!fullPath.startsWith(uploadsPath)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    res.download(fullPath);
  } catch (error) {
    res.status(500).json({ error: 'Download failed' });
  }
});

// Image steganography routes
app.post('/api/embed/image', upload.single('image'), cleanupFiles, async (req, res) => {
  try {
    const { message, password, algorithm, encryptionType, parameters } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const result = await imageStego.embed({
      imagePath: req.file.path,
      message,
      password,
      algorithm,
      encryptionType,
      parameters: JSON.parse(parameters || '{}')
    });

    res.json({
      success: true,
      stegoImage: result.stegoImage,
      metadata: result.metadata,
      preview: result.preview
    });
  } catch (error) {
    console.error('Image embedding error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/extract/image', upload.single('image'), cleanupFiles, async (req, res) => {
  try {
    const { password, wordlist, algorithm } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const result = await imageStego.extract({
      imagePath: req.file.path,
      password,
      wordlist: wordlist ? JSON.parse(wordlist) : null,
      algorithm
    });

    res.json(result);
  } catch (error) {
    console.error('Image extraction error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Audio steganography routes
app.post('/api/embed/audio', upload.single('audio'), cleanupFiles, async (req, res) => {
  try {
    const { message, password, algorithm, encryptionType, parameters } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    const result = await audioStego.embed({
      audioPath: req.file.path,
      message,
      password,
      algorithm,
      encryptionType,
      parameters: JSON.parse(parameters || '{}')
    });

    res.json({
      success: true,
      stegoAudio: result.stegoAudio,
      metadata: result.metadata,
      preview: result.preview
    });
  } catch (error) {
    console.error('Audio embedding error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/extract/audio', upload.single('audio'), cleanupFiles, async (req, res) => {
  try {
    const { password, wordlist, algorithm } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    const result = await audioStego.extract({
      audioPath: req.file.path,
      password,
      wordlist: wordlist ? JSON.parse(wordlist) : null,
      algorithm
    });

    res.json(result);
  } catch (error) {
    console.error('Audio extraction error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Detection and analysis routes
app.post('/api/analyze', upload.single('file'), cleanupFiles, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    // Explicitly reject JPEG images for analysis
    const isJpeg = req.file.mimetype === 'image/jpeg' || /\.(jpe?g)$/i.test(req.file.originalname || '');
    if (isJpeg) {
      return res.status(415).json({ error: 'JPEG files are not accepted for analysis. Please use a non-JPEG format.' });
    }

    const analysis = await detection.analyzeFile(req.file.path);
    res.json(analysis);
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Forensic tools routes
app.post('/api/forensic/visualize', upload.single('file'), cleanupFiles, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const visualizations = await forensic.generateVisualizations(req.file.path);
    res.json(visualizations);
  } catch (error) {
    console.error('Forensic visualization error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/forensic/report', upload.single('file'), cleanupFiles, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { format = 'pdf', redactSecret = false } = req.body;
    const report = await forensic.generateReport(req.file.path, { format, redactSecret });
    
    res.setHeader('Content-Type', format === 'pdf' ? 'application/pdf' : 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="forensic-report.${format}"`);
    res.send(report);
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Serve static files from React build
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
  });
}

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

