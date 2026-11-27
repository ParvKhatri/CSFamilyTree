const { Jimp } = require('jimp');
const fs = require('fs');

async function makeTransparent(inputPath, outputPath) {
  try {
    const image = await Jimp.read(inputPath);
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
      const red = this.bitmap.data[idx + 0];
      const green = this.bitmap.data[idx + 1];
      const blue = this.bitmap.data[idx + 2];
      
      // If the pixel is mostly white
      if (red > 220 && green > 220 && blue > 220) {
        this.bitmap.data[idx + 3] = 0; // Make transparent
      } else {
        // Enhance the brown slightly to remove anti-aliasing gray halos
        this.bitmap.data[idx + 0] = 74;  // #4a
        this.bitmap.data[idx + 1] = 46;  // #2e
        this.bitmap.data[idx + 2] = 18;  // #12
        this.bitmap.data[idx + 3] = 255;
      }
    });
    
    await image.write(outputPath);
    console.log('Successfully created transparent PNG');
  } catch (err) {
    console.error('Error:', err);
  }
}

const input = 'C:\\Users\\vc\\.gemini\\antigravity\\brain\\a0f867ee-7899-4cba-ba43-a7a8aaecf0dc\\namdev_full_trace_no_frets_1790268335720.jpg';
const output = 'd:\\familyTree2\\public\\sant_namdev_icon.png';

makeTransparent(input, output);
