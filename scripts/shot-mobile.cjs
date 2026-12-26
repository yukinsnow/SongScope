const { runBrowser } = require('./browser.cjs');
const capture = require('./shot.cjs');
if (!process.env.SONG) throw new Error('Set SONG to an authorized local project');
runBrowser(() => capture({ file: process.env.SONG, mobile: true }));
