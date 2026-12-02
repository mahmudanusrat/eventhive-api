import { pool } from "../../db";

const createBookingRepositoryFunction = async (
  eventId: number,
  attendeeId: number,
  ticketsBooked: number
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT
        id,
        organizer_id,
        date,
        available_seats,
        price,
        (date <= NOW()) AS has_passed
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );

    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return {
        statusCode: 404,
        message: "Event not found",
      };
    }

    const event = eventResult.rows[0];

    if (Number(event.organizer_id) === attendeeId) {
      await client.query("ROLLBACK");

      return {
        statusCode: 403,
        message: "Organizers cannot book their own events",
      };
    }

    if (event.has_passed) {
      await client.query("ROLLBACK");

      return {
        statusCode: 400,
        message: "Event has already passed",
      };
    }

    if (Number(event.available_seats) < ticketsBooked) {
      await client.query("ROLLBACK");

      return {
        statusCode: 400,
        message: "Insufficient seats available",
      };
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [ticketsBooked, eventId]
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
      )
     SELECT
    id,
    $2::INTEGER,
    $3::INTEGER,
    price * $3::INTEGER,
    'confirmed'
  FROM events
  WHERE id = $1
  RETURNING *`,
      [eventId, attendeeId, ticketsBooked]
    );

    await client.query("COMMIT");

    return {
      statusCode: 201,
      message: "Tickets booked successfully",
      data: bookingResult.rows[0],
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsRepositoryFunction = async (userId: number) => {
  const result = await pool.query(
    `SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings AS b
    JOIN events AS e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows;
};


const cancelBookingRepositoryFunction = async (
  bookingId: number,
  userId: number
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      `SELECT
        b.*,
        e.date AS event_date,
        (e.date <= NOW()) AS has_passed
       FROM bookings AS b
       JOIN events AS e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b, e`,
      [bookingId]
    );

    if (bookingResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return {
        statusCode: 404,
        message: "Booking not found",
      };
    }

    const booking = bookingResult.rows[0];

    if (Number(booking.attendee_id) !== userId) {
      await client.query("ROLLBACK");

      return {
        statusCode: 403,
        message: "You do not have permission",
      };
    }

    if (booking.status === "cancelled") {
      await client.query("ROLLBACK");

      return {
        statusCode: 409,
        message: "Booking is already cancelled",
      };
    }

    if (booking.has_passed) {
      await client.query("ROLLBACK");

      return {
        statusCode: 400,
        message: "Cannot cancel booking after event has started",
      };
    }

    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [bookingId]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query("COMMIT");

    return {
      statusCode: 200,
      message: "Booking cancelled successfully",
      data: updatedBooking.rows[0],
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingRepository = {
  createBookingRepositoryFunction,
  getUserBookingsRepositoryFunction,
  cancelBookingRepositoryFunction
  
};