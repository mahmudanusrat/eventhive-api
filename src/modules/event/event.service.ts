import type { ICreateEvent } from "../../types";
import { eventRepository } from "./event.repository";

const createEventServiceFunction = async (
  payload: ICreateEvent,
  userId: number
) => {
  return await eventRepository.createEventRepositoryFunction(
    payload,
    userId
  );
};

const getAllEventsServiceFunction = async (search?: string) => {
  return await eventRepository.getAllEventsRepositoryFunction(search);
};


const getSingleEventServiceFunction = async (id: number) => {
  return await eventRepository.getSingleEventRepositoryFunction(id);
};

const updateEventServiceFunction = async (
  id: number,
  userId: number,
  payload: Partial<ICreateEvent>
) => {
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      statusCode: 400,
      message: "Invalid update data",
    };
  }

  const fields = Object.keys(payload);

  if (
    fields.length === 0 ||
    fields.some((field) => !allowedFields.includes(field))
  ) {
    return {
      statusCode: 400,
      message: "Invalid or empty update data",
    };
  }

  const event = await eventRepository.findEventByIdRepositoryFunction(id);

  if (!event) {
    return {
      statusCode: 404,
      message: "Event not found",
    };
  }

  if (Number(event.organizer_id) !== userId) {
    return {
      statusCode: 403,
      message: "You do not have permission",
    };
  }


  for (const field of fields) {
    const value = payload[field as keyof ICreateEvent];

    if (value === undefined || value === null) {
      return {
        statusCode: 400,
        message: `Invalid ${field}`,
      };
    }

    if (
      ["title", "description", "category", "location"].includes(field) &&
      (typeof value !== "string" || !value.trim())
    ) {
      return {
        statusCode: 400,
        message: `Invalid ${field}`,
      };
    }
  }

  if (
    payload.total_seats !== undefined &&
    (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0)
  ) {
    return {
      statusCode: 400,
      message: "Invalid total_seats",
    };
  }

  if (
    payload.price !== undefined &&
    (typeof payload.price !== "number" ||
      !Number.isFinite(payload.price) ||
      payload.price < 0)
  ) {
    return {
      statusCode: 400,
      message: "Invalid price",
    };
  }

  if (
    payload.date !== undefined &&
    (typeof payload.date !== "string" ||
      Number.isNaN(Date.parse(payload.date)))
  ) {
    return {
      statusCode: 400,
      message: "Invalid date",
    };
  }

  let availableSeats: number | undefined;

  if (payload.total_seats !== undefined) {
    const sold =
      await eventRepository.getConfirmedTicketsRepositoryFunction(id);

    availableSeats = payload.total_seats - sold;

    if (availableSeats < 0) {
      return {
        statusCode: 400,
        message: "Total seats cannot be less than tickets sold",
      };
    }
  }

  const updatedEvent =
    await eventRepository.updateEventRepositoryFunction(
      id,
      payload,
      availableSeats
    );

  return {
    statusCode: 200,
    message: "Event updated successfully",
    data: updatedEvent,
  };
};


const deleteEventServiceFunction = async (
  id: number,
  userId: number
) => {
  return await eventRepository.deleteEventRepositoryFunction(id, userId);
};

export const eventService = {
  createEventServiceFunction,
  getAllEventsServiceFunction,
  getSingleEventServiceFunction,
  updateEventServiceFunction,
  deleteEventServiceFunction,
};