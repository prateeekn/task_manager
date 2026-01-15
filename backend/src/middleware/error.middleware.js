// 404 handler
const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    message: "Route not found",
  });
};

// Centralized error handler
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // eslint-disable-next-line no-console
  console.error("Error:", err);

  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error";

  res.status(statusCode).json({
    message,
  });
};

module.exports = { notFoundHandler, errorHandler };


