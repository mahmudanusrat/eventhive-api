
import type { ErrorRequestHandler } from "express";
import AppError from "../utils/appError";

const errorHandler: ErrorRequestHandler = (
  error,
  req,
  res,
  next
) => {
  console.error(error);

  let statusCode = 500;
  let message = "Internal server error";

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (
    error instanceof Error &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    statusCode = error.statusCode;

    if (statusCode < 500) {
      message = error.message;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorHandler;
