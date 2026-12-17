'use strict';

const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });

const files = ['index.html', 'style.css', 'app.js'];
for (const name of files) {
  fs.copyFileSync(path.join(__dirname, name), path.join(out, name));
}

console.log('dist ready: ' + files.join(', '));