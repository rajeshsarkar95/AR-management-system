const fs = require('node:fs');
const path = require('node:path');

fs.rmSync(path.join(process.cwd(), '.next'), {
  recursive: true,
  force: true,
});
