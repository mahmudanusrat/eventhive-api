import type { ICreateBooking } from "../../types";
import { bookingRepository } from "./booking.repository";

const createBookingServiceFunction = async (
  payload: ICreateBooking,
  attendeeId: number
) => {
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    return {
      statusCode: 400,
      message: "Invalid booking data",
    };
  }

  const { event_id, tickets_booked } = payload;

  if (
    !Number.isInteger(event_id) ||
    event_id <= 0
  ) {
    return {
      statusCode: 400,
      message: "Invalid event ID",
    };
  }

  if (
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0
  ) {
    return {
      statusCode: 400,
      message: "Invalid ticket quantity",
    };
  }

  return await bookingRepository.createBookingRepositoryFunction(
    event_id,
    attendeeId,
    tickets_booked
  );
};

const getUserBookingsServiceFunction = async (userId: number) => {
  return await bookingRepository.getUserBookingsRepositoryFunction(
    userId
  );
};

const cancelBookingServiceFunction = async (
  bookingId: number,
  userId: number
) => {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return {
      statusCode: 400,
      message: "Invalid booking ID",
    };
  }

  return await bookingRepository.cancelBookingRepositoryFunction(
    bookingId,
    userId
  );
};

export const bookingService = {
  createBookingServiceFunction,
  getUserBookingsServiceFunction,
  cancelBookingServiceFunction

};