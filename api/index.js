let cachedApp = null;
let loadError = null;

try {
  const mod = require('./server.bundle.cjs');
  cachedApp = mod.default || mod;
} catch (err) {
  loadError = err;
}

module.exports = function vercelApiHandler(req, res) {
  if (loadError || !cachedApp) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error: loadError ? `API startup error: ${loadError.message}` : 'API failed to initialize',
      })
    );
    return;
  }

  // Restore original /api/... path when Vercel rewrites /api/(.*) -> /api/index.js?__path=/api/$1
  try {
    const parsed = new URL(req.url || '/', 'http://localhost');
    const targetPath = parsed.searchParams.get('__path');
    if (targetPath) {
      parsed.searchParams.delete('__path');
      const remainingQuery = parsed.searchParams.toString();
      req.url = remainingQuery ? `${targetPath}?${remainingQuery}` : targetPath;
    }
  } catch {
    // Keep req.url unchanged if URL parsing fails
  }

  return cachedApp(req, res);
};
