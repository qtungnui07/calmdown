const { mkdir, readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico').default;

async function generateIcon() {
  const output = path.resolve(__dirname, '..', 'build');
  await mkdir(output, { recursive: true });
  const svg = await readFile(path.resolve(__dirname, '..', 'public', 'favicon.svg'));
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngFiles = await Promise.all(sizes.map(async (size) => {
    const file = path.join(output, `icon-${size}.png`);
    await sharp(svg, { density: 384 }).resize(size, size).png().toFile(file);
    return file;
  }));
  await writeFile(path.join(output, 'icon.png'), await readFile(pngFiles.at(-1)));
  await writeFile(path.join(output, 'icon.ico'), await pngToIco(pngFiles));
  console.log('Windows icon written to build/icon.ico');
}

generateIcon().catch((error) => { console.error(error); process.exitCode = 1; });
