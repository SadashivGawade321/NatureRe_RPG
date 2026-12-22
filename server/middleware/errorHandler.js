/**
 * Central Express error handler.
 */
export function errorHandler(err, req, res, _next) {
  console.error('[API Error]', err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'An unexpected server error occurred.',
  });
}
