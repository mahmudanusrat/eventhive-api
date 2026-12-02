import type { NextFunction, Request, Response } from "express";
import { eventService } from "./event.service";

const createEventControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await eventService.createEventServiceFunction(req.body,
req.user!.id);

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error: any) {
    next(error);
  }
};

const getAllEventsControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const search = req.query.search as string | undefined;

    const result = await eventService.getAllEventsServiceFunction(search);

    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleEventControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const result = await eventService.getSingleEventServiceFunction(id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


const updateEventControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized",
      });
    }

    const result = await eventService.updateEventServiceFunction(
      id,
      userId,
      req.body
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

const deleteEventControllerFunction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized",
      });
    }

    const result = await eventService.deleteEventServiceFunction(
      id,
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
      data: null,
    });
  } catch (error) {
    next(error);
  }
};
export const eventController = {
  createEventControllerFunction,
  getAllEventsControllerFunction,
  getSingleEventControllerFunction,
  updateEventControllerFunction,
  deleteEventControllerFunction
};
