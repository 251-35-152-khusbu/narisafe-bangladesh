const mod = require('./server.bundle.cjs');
const app = mod.default || mod;

module.exports = app;
