const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
fs.rmSync(output, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), output, { recursive: true });
fs.cpSync(path.join(root, 'static', 'media'), path.join(output, 'media'), { recursive: true });
console.log('Static site built in dist/');
