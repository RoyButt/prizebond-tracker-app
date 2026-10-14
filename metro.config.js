const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundle the prepopulated SQLite file, and the wasm that expo-sqlite needs on web.
config.resolver.assetExts.push('db', 'wasm');

// expo-sqlite on web needs SharedArrayBuffer, which requires these headers (dev server only).
config.server.enhanceMiddleware = middleware => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  return middleware(req, res, next);
};

module.exports = config;
