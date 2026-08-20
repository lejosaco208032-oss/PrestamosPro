import fs from 'fs';
import path from 'path';

// Copy icon-192 to favicon.png and favicon.ico in public/
const src192 = fs.readFileSync(path.resolve('public/icon-192.png'));
fs.writeFileSync(path.resolve('public/favicon.png'), src192);
fs.writeFileSync(path.resolve('public/favicon.ico'), src192);
fs.writeFileSync(path.resolve('favicon.png'), src192);
fs.writeFileSync(path.resolve('favicon.ico'), src192);

console.log('✅ Favicon created');
