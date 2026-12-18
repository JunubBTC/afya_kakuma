#!/usr/bin/env node
import { cp, access } from 'fs/promises';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const webDistPath = join(__dirname, '../../web/dist');
const authPublicPath = join(__dirname, '../public');

// Wait for the Vite build to complete
async function waitForDist(maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      await access(webDistPath);
      return true;
    } catch {
      console.log(`Waiting for Vite build... (${i + 1}/${maxAttempts})`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  return false;
}

try {
  console.log('Waiting for Vite build to complete...');
  const distExists = await waitForDist();
  
  if (!distExists) {
    console.error('Vite build not found after waiting. Continuing without web app...');
    process.exit(0); // Don't fail the build, just skip copying
  }
  
  console.log('Copying Vite build to Next.js public directory...');
  await cp(webDistPath, authPublicPath, { recursive: true, force: true });
  
  // Rename index.html to app.html
  const { rename } = await import('fs/promises');
  await rename(join(authPublicPath, 'index.html'), join(authPublicPath, 'app.html'));
  
  console.log('✓ Vite build copied successfully');
} catch (error) {
  console.error('Failed to copy Vite build:', error.message);
  // Don't fail the build, auth API can still work without the web UI
  console.log('Continuing build without web app UI...');
}
