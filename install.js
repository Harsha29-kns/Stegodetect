#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Installing Steganography Toolkit...\n');

try {
  // Install server dependencies
  console.log('📦 Installing server dependencies...');
  execSync('npm install', { stdio: 'inherit' });
  
  // Install client dependencies
  console.log('📦 Installing client dependencies...');
  execSync('cd client && npm install', { stdio: 'inherit' });
  
  // Create necessary directories
  console.log('📁 Creating directories...');
  const dirs = ['server/uploads', 'server/temp', 'server/logs'];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`✅ Created ${dir}`);
    }
  });
  
  console.log('\n🎉 Installation completed successfully!');
  console.log('\n📋 Next steps:');
  console.log('1. Run: npm run dev');
  console.log('2. Open: http://localhost:3000');
  console.log('3. API: http://localhost:5000');
  console.log('\n⚠️  Security Notice: This tool is for educational and authorized use only.');
  
} catch (error) {
  console.error('❌ Installation failed:', error.message);
  process.exit(1);
}


