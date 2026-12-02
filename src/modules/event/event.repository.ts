import { pool } from "../../db";
import type { ICreateEvent, IEvent } from "../../types";

const createEventRepositoryFunction = async (
  payload: ICreateEvent,
  userId: number
) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  const result = await pool.query<IEvent>(
    `INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      userId,
    ]
  );

  return result.rows[0];
};


const getAllEventsRepositoryFunction = async (search?: string) => {
  const result = await pool.query<IEvent>(
    `SELECT * FROM events
     WHERE (
       $1::TEXT IS NULL
       OR title ILIKE $1
       OR description ILIKE $1
     )
     ORDER BY created_at DESC`,
    [search ? `%${search}%` : null]
  );

  return result.rows;
};


const getSingleEventRepositoryFunction = async (id: number) => {
  const result = await pool.query(
    `SELECT
      events.*,
      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer
    FROM events
    JOIN users ON events.organizer_id = users.id
    WHERE events.id = $1`,
    [id]
  );

  return result.rows[0];
};


const findEventByIdRepositoryFunction = async (id: number) => {
  const result = await pool.query<IEvent>(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );

  return result.rows[0];
};


const getConfirmedTicketsRepositoryFunction = async (id: number) => {
  const result = await pool.query(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
     FROM bookings
     WHERE event_id = $1
     AND status = 'confirmed'`,
    [id]
  );

  return Number(result.rows[0].sold);
};


const updateEventRepositoryFunction = async (
  id: number,
  payload: Partial<ICreateEvent>,
  availableSeats?: number
) => {
  const columnMap: Record<keyof ICreateEvent, string> = {
    title: "title",
    description: "description",
    category: "category",
    date: "date",
    location: "location",
    total_seats: "total_seats",
    price: "price",
  };

  const fields = Object.keys(payload) as (keyof ICreateEvent)[];

  const values: (string | number)[] = [];
  const setParts: string[] = [];

  fields.forEach((field) => {
    const value = payload[field];

    if (value !== undefined) {
      values.push(value);
      setParts.push(`${columnMap[field]} = $${values.length}`);
    }
  });

  if (payload.total_seats !== undefined && availableSeats !== undefined) {
    values.push(availableSeats);
    setParts.push(`available_seats = $${values.length}`);
  }

  setParts.push("updated_at = NOW()");

  values.push(id);

  const result = await pool.query(
    `UPDATE events
     SET ${setParts.join(", ")}
     WHERE id = $${values.length}
     RETURNING *`,
    values
  );

  return result.rows[0];
};


const deleteEventRepositoryFunction = async (
  id: number,
  userId: number
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return {
        statusCode: 404,
        message: "Event not found",
      };
    }

    if (Number(eventResult.rows[0].organizer_id) !== userId) {
      await client.query("ROLLBACK");

      return {
        statusCode: 403,
        message: "You do not have permission",
      };
    }

    const bookingResult = await client.query(
      `SELECT EXISTS (
        SELECT 1
        FROM bookings
        WHERE event_id = $1
        AND status = 'confirmed'
      ) AS has_confirmed_bookings`,
      [id]
    );

    if (bookingResult.rows[0].has_confirmed_bookings) {
      await client.query("ROLLBACK");

      return {
        statusCode: 400,
        message: "Cannot delete event with confirmed bookings",
      };
    }

    
    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [id]
    );

    await client.query("COMMIT");

    return {
      statusCode: 200,
      message: "Event deleted successfully",
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventRepository = {
  createEventRepositoryFunction,
  getAllEventsRepositoryFunction,
  getSingleEventRepositoryFunction,
  findEventByIdRepositoryFunction,
  getConfirmedTicketsRepositoryFunction,
  updateEventRepositoryFunction,
  deleteEventRepositoryFunction,
};