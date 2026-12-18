#!/usr/bin/env node
import { cp } from 'fs/promises';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const webDistPath = join(__dirname, '../../web/dist');
const authPublicPath = join(__dirname, '../public');

try {
  console.log('Copying Vite build to Next.js public directory...');
  await cp(webDistPath, authPublicPath, { recursive: true });
  
  // Rename index.html to app.html
  const { rename } = await import('fs/promises');
  await rename(join(authPublicPath, 'index.html'), join(authPublicPath, 'app.html'));
  
  console.log('✓ Vite build copied successfully');
} catch (error) {
  console.error('Failed to copy Vite build:', error.message);
  process.exit(1);
}
