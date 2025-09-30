module.exports = function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  if (err.name === 'CastError') status = 400;
  if (err.code === 'LIMIT_FILE_SIZE') { status = 413; err.message ||= 'File too large'; }
  if (res.headersSent) return next(err);

  const body = { error: err.message || 'Internal Server Error' };
  if (process.env.NODE_ENV !== 'production') {
    body.stack = err.stack; body.details = { name: err.name, code: err.code };
  }
  res.status(status).json(body);
};
