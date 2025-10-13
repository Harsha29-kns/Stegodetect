#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Steganography Toolkit...\n');

// Start the server
console.log('🔧 Starting server on port 5000...');
const server = spawn('node', ['server/index.js'], {
  stdio: 'inherit',
  shell: true
});

// Start the client
console.log('⚛️  Starting React client on port 3000...');
const client = spawn('npm', ['start'], {
  cwd: path.join(__dirname, 'client'),
  stdio: 'inherit',
  shell: true
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  server.kill();
  client.kill();
  process.exit(0);
});

server.on('error', (err) => {
  console.error('❌ Server error:', err);
});

client.on('error', (err) => {
  console.error('❌ Client error:', err);
});


