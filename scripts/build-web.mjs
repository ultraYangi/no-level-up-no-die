import { mkdir, copyFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
await mkdir(new URL('dist/image/', root), { recursive: true });
await copyFile(new URL('icon/icon.ico', root), new URL('icon.ico', root));
await copyFile(new URL('icon/icon.ico', root), new URL('src-tauri/icons/icon.ico', root));
for (const file of ['index.html', 'style.css', 'app.js', 'game.js', 'icon.ico', 'image/background.jpg']) {
  await copyFile(new URL(file, root), new URL(`dist/${file}`, root));
}
console.log('Web assets and icons copied to dist/');
