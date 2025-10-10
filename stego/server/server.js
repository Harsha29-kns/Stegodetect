const express = require('express');
const path = require('path');
const encodeRoutes = require('./routes/encodeRoutes');
const decodeRoutes = require('./routes/decodeRoutes');

const app = express();
const PORT = 3000;

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, '../public')));

// API routes
app.use('/api/encode', encodeRoutes);
app.use('/api/decode', decodeRoutes);

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});