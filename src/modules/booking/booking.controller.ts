import type { Request, Response, NextFunction } from "express";
import { bookingService } from "./booking.service";

const createBookingControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const attendeeId = req.user?.id;

    if (!attendeeId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized",
      });
    }

    const result = await bookingService.createBookingServiceFunction(
      req.body,
      attendeeId
    );

    if (result.statusCode !== 201) {
      return res.status(result.statusCode).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(201).json({
      success: true,
      message: result.message,
      data: "data" in result ? result.data : null,
    });
  } catch (error) {
    next(error);
  }
};

const getUserBookingsControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized",
      });
    }

    const result = await bookingService.getUserBookingsServiceFunction(
      userId
    );

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBookingControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const bookingId = Number(req.params.id);

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized",
      });
    }

    const result = await bookingService.cancelBookingServiceFunction(
      bookingId,
      userId
    );

    if (result.statusCode !== 200) {
      return res.status(result.statusCode).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    next(error);
  }
};
export const bookingController = {
  createBookingControllerFunction,
  getUserBookingsControllerFunction,
  cancelBookingControllerFunction

};