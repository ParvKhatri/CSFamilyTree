const { Jimp } = require('jimp');

async function createFavicon() {
  try {
    const icon = await Jimp.read('public/sant_namdev_icon.png');
    
    // Create base 1024x1024 background
    const bg1024 = new Jimp({ width: 1024, height: 1024, color: '#f4ecd8' });
    bg1024.composite(icon, 0, 0);
    await bg1024.write('public/favicon-1024x1024.png');
    
    // Resize for 512
    const bg512 = bg1024.clone().resize({ w: 512, h: 512 });
    await bg512.write('public/favicon-512x512.png');
    
    // Resize for 192
    const bg192 = bg1024.clone().resize({ w: 192, h: 192 });
    await bg192.write('public/favicon-192x192.png');
    
    // Generic favicon for standard HTML link
    await bg192.write('public/favicon.png');

    console.log('Successfully created PWA icons!');
  } catch (err) {
    console.error('Error creating favicon:', err);
  }
}

createFavicon();
