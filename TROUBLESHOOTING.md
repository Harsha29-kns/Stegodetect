# Troubleshooting Guide

## Common Issues and Solutions

### 1. Package Installation Issues

**Problem**: `npm ERR! notarget No matching version found for fft@^0.0.0`

**Solution**: The package.json has been updated to use `fft-js` instead of the non-existent `fft` package.

```bash
# Clean install
rm -rf node_modules package-lock.json
rm -rf client/node_modules client/package-lock.json
npm run setup
```

### 2. Port Already in Use

**Problem**: `Error: listen EADDRINUSE: address already in use :::5000`

**Solution**: Kill the process using the port or change the port.

```bash
# Find and kill process using port 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Or change port in server/index.js
const PORT = process.env.PORT || 5001;
```

### 3. Missing Dependencies

**Problem**: `Module not found` errors

**Solution**: Ensure all dependencies are installed correctly.

```bash
# Install all dependencies
npm run setup

# Or manual installation
npm install
cd client && npm install
```

### 4. File Upload Issues

**Problem**: File uploads not working

**Solution**: Check file size limits and supported formats.

- Maximum file size: 100MB
- Supported image formats: PNG, JPG, JPEG, BMP, TIFF
- Supported audio formats: WAV, MP3, FLAC, AAC, M4A

### 5. CORS Issues

**Problem**: CORS errors in browser console

**Solution**: The server includes CORS middleware, but if issues persist:

```javascript
// In server/index.js, update CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));
```

### 6. Memory Issues

**Problem**: Out of memory errors during processing

**Solution**: Increase Node.js memory limit.

```bash
# Windows
set NODE_OPTIONS=--max-old-space-size=4096
npm run dev

# Linux/Mac
export NODE_OPTIONS=--max-old-space-size=4096
npm run dev
```

### 7. Sharp Installation Issues

**Problem**: Sharp installation fails on Windows

**Solution**: Install Visual Studio Build Tools or use prebuilt binaries.

```bash
# Install with prebuilt binaries
npm install --platform=win32 --arch=x64 sharp
```

### 8. React Scripts Issues

**Problem**: React scripts not working

**Solution**: Clear cache and reinstall.

```bash
cd client
rm -rf node_modules package-lock.json
npm install
npm start
```

## Development Tips

### 1. Hot Reload Issues
- Restart both server and client if hot reload stops working
- Check for syntax errors in the code
- Clear browser cache

### 2. File Processing Performance
- Large files may take time to process
- Use progress indicators for user feedback
- Consider implementing file size warnings

### 3. Security Considerations
- Files are automatically deleted after 24 hours
- Rate limiting is enabled (100 requests per 15 minutes)
- All activities are logged for audit purposes

## Getting Help

If you encounter issues not covered in this guide:

1. Check the console logs for error messages
2. Verify all dependencies are installed correctly
3. Ensure you're using Node.js v16 or higher
4. Check that all required ports (3000, 5000) are available

## System Requirements

- Node.js v16 or higher
- npm v7 or higher
- Windows 10/11, macOS 10.15+, or Linux
- At least 4GB RAM
- 1GB free disk space


