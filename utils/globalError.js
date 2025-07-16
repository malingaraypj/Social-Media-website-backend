const AppError = require("./appError");

/**
 * Handles MongoDB duplicate field errors by extracting the duplicate key information
 * and creating a user-friendly error message.
 * @param {Error} err - The MongoDB duplicate key error
 * @returns {AppError} - Custom operational error with formatted message
 */

const handleDuplicateFieldsDB = (err) => {
  const value = err.keyValue ? Object.values(err.keyValue)[0] : "unknown"; // Extract duplicate field value from MongoDB error (either the value or 'unknown')
  const field = Object.keys(err.keyPattern)[0]; // Get the field name that caused the duplicate error

  const message = `Duplicate field (${field}): '${value}'. Please use another value!`; // Create descriptive error message
  return new AppError(message, 400);
};

/**
 * Handles MongoDB CastErrors (invalid ID formats or type mismatches)
 * by creating a descriptive error message.
 * @param {Error} err - The MongoDB CastError
 * @returns {AppError} - Custom operational error with formatted message
 */

const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}.`;
  return new AppError(message, 400);
};

const handleValidationErrorDB = (err) => {
  const message = err.message;
  return new AppError(message, 400);
}

/**
 * Sends detailed error response in development environment
 * including stack traces and full error object.
 * @param {Error} err - The error object
 * @param {Response} res - Express response object
 * @param {Request} req - Express request object
 */
const sendErrorDev = (err, res, req) => {
  return res.status(err.statusCode).json({
    status: err.status,
    message: err.message,
    error: err, // Full error object
    stack: err.stack, // Stack trace for debugging
  });
};

/**
 * Sends minimal error response in production environment
 * to avoid complication the user experience.
 * @param {Error} err - The error object
 * @param {Response} res - Express response object
 * @param {Request} req - Express request object
 */

const sendErrorProd = (err, res, req) => {
  res.status(err.statusCode).json({
    message: err.isOperational ? err.message : "Something went wrong", // Only show operational errors
  });
};

/**
 * Global error handling middleware that centralizes error processing
 * and sends appropriate responses based on environment.
 * @param {Error} err - The error object
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {NextFunction} next - Express next middleware function
 */
const globalErrorHandler = (err, req, res, next) => {
  // Set default values if not provided
  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  // Development: Send verbose error information
  if (process.env.NODE_ENV === "development") {
    sendErrorDev(err, res, req);
    return;
  }

  // Production: Handle specific MongoDB errors
  if (err.code === 11000) err = handleDuplicateFieldsDB(err); // Duplicate key error
  if (err.name === "CastError") err = handleCastErrorDB(err); // Invalid ID format
  if (err.name === "ValidationError") err = handleValidationErrorDB(err); // Handle validation errors

  // Production: Send sanitized error response
  sendErrorProd(err, res, req);
};

module.exports = globalErrorHandler;
