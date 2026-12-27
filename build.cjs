const fs = require('node:fs');
const read = file => fs.readFileSync('src/' + file,'utf8').trim();
const metadata = read('metadata.txt').replace('{{version}}',require('./package.json').version);
const sections = [metadata, "(() => {\n'use strict';\nif (window !== top) return;",
  'const SETTINGS_CSS = ' + JSON.stringify(read('settings.css')) + ';',
  'const FEED_CSS = ' + JSON.stringify(read('feed.css')) + ';',
  ...['settings','scope','telemetry','prefetch','photos','video-gate','media','virtual','main'].map(name=>read(name + '.js')), '})();\n'];
const source = sections.join('\n\n');
new (require('node:vm').Script)(source);
fs.writeFileSync('facebook-lite.user.js',source);
