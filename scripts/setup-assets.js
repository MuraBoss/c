const fs = require('fs');
const https = require('https');
const path = require('path');

// Create directories if they don't exist
const createDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
};

// Download file from URL
const downloadFile = (url, filepath) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`Downloaded: ${filepath}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(filepath, () => {}); // Delete the file on error
      reject(err);
    });
  });
};

// Create placeholder image
const createPlaceholderImage = (filepath, width, height, text) => {
  // This would create a simple SVG placeholder
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#1a1a2e"/>
    <text x="50%" y="50%" font-family="Arial" font-size="24" fill="#DA1F62" text-anchor="middle" dy=".3em">${text}</text>
  </svg>`;
  
  fs.writeFileSync(filepath, svg);
  console.log(`Created placeholder: ${filepath}`);
};

async function setupAssets() {
  console.log('Setting up chiMMi assets...\n');

  // Create asset directories
  createDir('./assets');
  createDir('./assets/fonts');
  createDir('./assets/icons');

  // Create placeholder images
  createPlaceholderImage('./assets/icon.png', 1024, 1024, 'chiMMi');
  createPlaceholderImage('./assets/splash.png', 1284, 2778, 'chiMMi');
  createPlaceholderImage('./assets/adaptive-icon.png', 1024, 1024, 'chiMMi');
  createPlaceholderImage('./assets/favicon.png', 48, 48, 'C');

  console.log('\n✅ Asset setup complete!');
  console.log('\n📋 Next steps:');
  console.log('1. Export assets from Figma design');
  console.log('2. Replace placeholder files with actual designs');
  console.log('3. Add Inter font files to assets/fonts/');
  console.log('4. Run: npm install && npm start');
}

setupAssets().catch(console.error);
