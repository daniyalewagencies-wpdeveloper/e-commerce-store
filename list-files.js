const fs = require('fs');
const path = require('path');

function listFiles(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== '.next') {
        listFiles(fullPath);
      }
    } else {
      console.log(fullPath);
    }
  }
}

listFiles('.');
