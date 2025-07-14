const AppError = require("./appError");

const handleDuplicateFieldsDB = (err) => {
  // Extract duplicate field value from MongoDB error
  const value = err.keyValue ? Object.values(err.keyValue)[0] : "unknown";
  const field = Object.keys(err.keyPattern)[0];
  const message = `Duplicate field (${field}): '${value}'. Please use another value!`;
  return new AppError(message, 400);
};

const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}.`;
  console.log(message);
  return new AppError(message, 400);
};

const sendErrorDev = (err, res, req) => {
  return res.status(err.statusCode).json({
    status: err.status,
    message: err.message,
    error: err,
    stack: err.stack,
  });
};

const sendErrorProd = (err, res, req) => {
  res.status(err.statusCode).json({
    message: err.isOperational ? err.message : "Something went wrong",
  });
};

const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  if (process.env.NODE_ENV === "development") sendErrorDev(err, res, req);

  if (err.code === 11000) err = handleDuplicateFieldsDB(err);
  if (err.name === "CastError") err = handleCastErrorDB(err);

  sendErrorProd(err, res, req);
};

module.exports = globalErrorHandler;
