
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/server.ts
import "dotenv/config";

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN
};
var config_default = config;

// src/db/index.ts
import { Pool } from "pg";
var pool = new Pool({
  connectionString: config_default.connection_string
});
var initDatabase = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("database connected!");
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
};

// src/modules/auth/auth.repository.ts
var createUserRepositoryFunction = async (payload, hashedPassword) => {
  const { name, email, role } = payload;
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role ?? "attendee"]
  );
  return result.rows[0];
};
var findUserByEmailRepositoryFunction = async (email) => {
  const result = await pool.query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0];
};
var authRepository = {
  createUserRepositoryFunction,
  findUserByEmailRepositoryFunction
};

// src/modules/auth/auth.service.ts
var signUp = async (payLoad) => {
  const { name, email, password, role } = payLoad;
  if (!name || !email || !password) {
    return {
      error: true,
      statusCode: 400,
      message: "Name, email and password are required"
    };
  }
  if (role !== void 0 && role !== "attendee" && role !== "organizer") {
    return {
      error: true,
      statusCode: 400,
      message: "Role must be attendee or organizer"
    };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return {
      error: true,
      statusCode: 400,
      message: "Invalid email format"
    };
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await authRepository.createUserRepositoryFunction(
      payLoad,
      hashedPassword
    );
    return {
      error: false,
      data: result
    };
  } catch (error) {
    if (error.code === "23505") {
      return {
        error: true,
        statusCode: 409,
        message: "Email already registered"
      };
    }
    return {
      error: true,
      statusCode: 500,
      message: "Internal Server Error"
    };
  }
};
var logIn = async (email, password) => {
  if (!email || !password) {
    return {
      error: true,
      statusCode: 400,
      message: "Email and password are required"
    };
  }
  const user = await authRepository.findUserByEmailRepositoryFunction(email);
  if (!user) {
    return {
      error: true,
      statusCode: 401,
      message: "Invalid email or password"
    };
  }
  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password
  );
  if (!isPasswordMatched) {
    return {
      error: true,
      statusCode: 401,
      message: "Invalid email or password"
    };
  }
  const jwtPayload = {
    id: user.id,
    role: user.role
  };
  const token = jwt.sign(
    jwtPayload,
    config_default.jwt_secret,
    {
      expiresIn: config_default.jwt_expires_in
    }
  );
  return {
    error: false,
    data: {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    }
  };
};
var authService = {
  signUp,
  logIn
};

// src/modules/auth/auth.controller.ts
var signUp2 = async (req, res, next) => {
  const result = await authService.signUp(req.body);
  if (result.error === true) {
    return res.status(result.statusCode ?? 500).json({
      success: false,
      message: result.message
    });
  }
  return res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result.data
  });
};
var logIn2 = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.logIn(email, password);
    if (result.error === true) {
      return res.status(result.statusCode ?? 500).json({
        success: false,
        message: result.message
      });
    }
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result.data
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  signUp: signUp2,
  logIn: logIn2
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signUp);
router.post("/login", authController.logIn);
var authRoute = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.repository.ts
var createEventRepositoryFunction = async (payload, userId) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payload;
  const result = await pool.query(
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
      userId
    ]
  );
  return result.rows[0];
};
var getAllEventsRepositoryFunction = async (search) => {
  const result = await pool.query(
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
var getSingleEventRepositoryFunction = async (id) => {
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
var findEventByIdRepositoryFunction = async (id) => {
  const result = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );
  return result.rows[0];
};
var getConfirmedTicketsRepositoryFunction = async (id) => {
  const result = await pool.query(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
     FROM bookings
     WHERE event_id = $1
     AND status = 'confirmed'`,
    [id]
  );
  return Number(result.rows[0].sold);
};
var updateEventRepositoryFunction = async (id, payload, availableSeats) => {
  const columnMap = {
    title: "title",
    description: "description",
    category: "category",
    date: "date",
    location: "location",
    total_seats: "total_seats",
    price: "price"
  };
  const fields = Object.keys(payload);
  const values = [];
  const setParts = [];
  fields.forEach((field) => {
    const value = payload[field];
    if (value !== void 0) {
      values.push(value);
      setParts.push(`${columnMap[field]} = $${values.length}`);
    }
  });
  if (payload.total_seats !== void 0 && availableSeats !== void 0) {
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
var deleteEventRepositoryFunction = async (id, userId) => {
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
        message: "Event not found"
      };
    }
    if (Number(eventResult.rows[0].organizer_id) !== userId) {
      await client.query("ROLLBACK");
      return {
        statusCode: 403,
        message: "You do not have permission"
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
        message: "Cannot delete event with confirmed bookings"
      };
    }
    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [id]
    );
    await client.query("COMMIT");
    return {
      statusCode: 200,
      message: "Event deleted successfully"
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var eventRepository = {
  createEventRepositoryFunction,
  getAllEventsRepositoryFunction,
  getSingleEventRepositoryFunction,
  findEventByIdRepositoryFunction,
  getConfirmedTicketsRepositoryFunction,
  updateEventRepositoryFunction,
  deleteEventRepositoryFunction
};

// src/modules/event/event.service.ts
var createEventServiceFunction = async (payload, userId) => {
  return await eventRepository.createEventRepositoryFunction(
    payload,
    userId
  );
};
var getAllEventsServiceFunction = async (search) => {
  return await eventRepository.getAllEventsRepositoryFunction(search);
};
var getSingleEventServiceFunction = async (id) => {
  return await eventRepository.getSingleEventRepositoryFunction(id);
};
var updateEventServiceFunction = async (id, userId, payload) => {
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      statusCode: 400,
      message: "Invalid update data"
    };
  }
  const fields = Object.keys(payload);
  if (fields.length === 0 || fields.some((field) => !allowedFields.includes(field))) {
    return {
      statusCode: 400,
      message: "Invalid or empty update data"
    };
  }
  const event = await eventRepository.findEventByIdRepositoryFunction(id);
  if (!event) {
    return {
      statusCode: 404,
      message: "Event not found"
    };
  }
  if (Number(event.organizer_id) !== userId) {
    return {
      statusCode: 403,
      message: "You do not have permission"
    };
  }
  for (const field of fields) {
    const value = payload[field];
    if (value === void 0 || value === null) {
      return {
        statusCode: 400,
        message: `Invalid ${field}`
      };
    }
    if (["title", "description", "category", "location"].includes(field) && (typeof value !== "string" || !value.trim())) {
      return {
        statusCode: 400,
        message: `Invalid ${field}`
      };
    }
  }
  if (payload.total_seats !== void 0 && (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0)) {
    return {
      statusCode: 400,
      message: "Invalid total_seats"
    };
  }
  if (payload.price !== void 0 && (typeof payload.price !== "number" || !Number.isFinite(payload.price) || payload.price < 0)) {
    return {
      statusCode: 400,
      message: "Invalid price"
    };
  }
  if (payload.date !== void 0 && (typeof payload.date !== "string" || Number.isNaN(Date.parse(payload.date)))) {
    return {
      statusCode: 400,
      message: "Invalid date"
    };
  }
  let availableSeats;
  if (payload.total_seats !== void 0) {
    const sold = await eventRepository.getConfirmedTicketsRepositoryFunction(id);
    availableSeats = payload.total_seats - sold;
    if (availableSeats < 0) {
      return {
        statusCode: 400,
        message: "Total seats cannot be less than tickets sold"
      };
    }
  }
  const updatedEvent = await eventRepository.updateEventRepositoryFunction(
    id,
    payload,
    availableSeats
  );
  return {
    statusCode: 200,
    message: "Event updated successfully",
    data: updatedEvent
  };
};
var deleteEventServiceFunction = async (id, userId) => {
  return await eventRepository.deleteEventRepositoryFunction(id, userId);
};
var eventService = {
  createEventServiceFunction,
  getAllEventsServiceFunction,
  getSingleEventServiceFunction,
  updateEventServiceFunction,
  deleteEventServiceFunction
};

// src/modules/event/event.controller.ts
var createEventControllerFunction = async (req, res, next) => {
  try {
    const result = await eventService.createEventServiceFunction(
      req.body,
      req.user.id
    );
    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getAllEventsControllerFunction = async (req, res, next) => {
  try {
    const search = req.query.search;
    const result = await eventService.getAllEventsServiceFunction(search);
    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getSingleEventControllerFunction = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }
    const result = await eventService.getSingleEventServiceFunction(id);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }
    return res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var updateEventControllerFunction = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized"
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
        message: result.message
      });
    }
    return res.status(200).json({
      success: true,
      message: result.message,
      data: result.data
    });
  } catch (error) {
    next(error);
  }
};
var deleteEventControllerFunction = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized"
      });
    }
    const result = await eventService.deleteEventServiceFunction(
      id,
      userId
    );
    if (result.statusCode !== 200) {
      return res.status(result.statusCode).json({
        success: false,
        message: result.message
      });
    }
    return res.status(200).json({
      success: true,
      message: result.message,
      data: null
    });
  } catch (error) {
    next(error);
  }
};
var eventController = {
  createEventControllerFunction,
  getAllEventsControllerFunction,
  getSingleEventControllerFunction,
  updateEventControllerFunction,
  deleteEventControllerFunction
};

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var auth = (...requiredRoles) => {
  return (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: "You are not authorized"
        });
      }
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Invalid authorization token"
        });
      }
      const decode = jwt2.verify(token, config_default.jwt_secret);
      if (typeof decode !== "object" || decode === null || typeof decode.id !== "number" || !Number.isInteger(decode.id) || decode.id <= 0 || !["attendee", "organizer"].includes(decode.role)) {
        return res.status(401).json({
          success: false,
          message: "Invalid token payload"
        });
      }
      const user = decode;
      req.user = {
        id: user.id,
        role: user.role
      };
      if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission"
        });
      }
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }
  };
};
var auth_middleware_default = auth;

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post("/", auth_middleware_default("organizer"), eventController.createEventControllerFunction);
router2.get("/", eventController.getAllEventsControllerFunction);
router2.get("/:id", eventController.getSingleEventControllerFunction);
router2.patch("/:id", auth_middleware_default("organizer"), eventController.updateEventControllerFunction);
router2.delete("/:id", auth_middleware_default("organizer"), eventController.deleteEventControllerFunction);
var eventRoute = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.repository.ts
var createBookingRepositoryFunction = async (eventId, attendeeId, ticketsBooked) => {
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
        message: "Event not found"
      };
    }
    const event = eventResult.rows[0];
    if (Number(event.organizer_id) === attendeeId) {
      await client.query("ROLLBACK");
      return {
        statusCode: 403,
        message: "Organizers cannot book their own events"
      };
    }
    if (event.has_passed) {
      await client.query("ROLLBACK");
      return {
        statusCode: 400,
        message: "Event has already passed"
      };
    }
    if (Number(event.available_seats) < ticketsBooked) {
      await client.query("ROLLBACK");
      return {
        statusCode: 400,
        message: "Insufficient seats available"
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
      data: bookingResult.rows[0]
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookingsRepositoryFunction = async (userId) => {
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
var cancelBookingRepositoryFunction = async (bookingId, userId) => {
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
        message: "Booking not found"
      };
    }
    const booking = bookingResult.rows[0];
    if (Number(booking.attendee_id) !== userId) {
      await client.query("ROLLBACK");
      return {
        statusCode: 403,
        message: "You do not have permission"
      };
    }
    if (booking.status === "cancelled") {
      await client.query("ROLLBACK");
      return {
        statusCode: 409,
        message: "Booking is already cancelled"
      };
    }
    if (booking.has_passed) {
      await client.query("ROLLBACK");
      return {
        statusCode: 400,
        message: "Cannot cancel booking after event has started"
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
      data: updatedBooking.rows[0]
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingRepository = {
  createBookingRepositoryFunction,
  getUserBookingsRepositoryFunction,
  cancelBookingRepositoryFunction
};

// src/modules/booking/booking.service.ts
var createBookingServiceFunction = async (payload, attendeeId) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      statusCode: 400,
      message: "Invalid booking data"
    };
  }
  const { event_id, tickets_booked } = payload;
  if (!Number.isInteger(event_id) || event_id <= 0) {
    return {
      statusCode: 400,
      message: "Invalid event ID"
    };
  }
  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    return {
      statusCode: 400,
      message: "Invalid ticket quantity"
    };
  }
  return await bookingRepository.createBookingRepositoryFunction(
    event_id,
    attendeeId,
    tickets_booked
  );
};
var getUserBookingsServiceFunction = async (userId) => {
  return await bookingRepository.getUserBookingsRepositoryFunction(
    userId
  );
};
var cancelBookingServiceFunction = async (bookingId, userId) => {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return {
      statusCode: 400,
      message: "Invalid booking ID"
    };
  }
  return await bookingRepository.cancelBookingRepositoryFunction(
    bookingId,
    userId
  );
};
var bookingService = {
  createBookingServiceFunction,
  getUserBookingsServiceFunction,
  cancelBookingServiceFunction
};

// src/modules/booking/booking.controller.ts
var createBookingControllerFunction = async (req, res, next) => {
  try {
    const attendeeId = req.user?.id;
    if (!attendeeId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized"
      });
    }
    const result = await bookingService.createBookingServiceFunction(
      req.body,
      attendeeId
    );
    if (result.statusCode !== 201) {
      return res.status(result.statusCode).json({
        success: false,
        message: result.message
      });
    }
    return res.status(201).json({
      success: true,
      message: result.message,
      data: "data" in result ? result.data : null
    });
  } catch (error) {
    next(error);
  }
};
var getUserBookingsControllerFunction = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized"
      });
    }
    const result = await bookingService.getUserBookingsServiceFunction(
      userId
    );
    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var cancelBookingControllerFunction = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are not authorized"
      });
    }
    const result = await bookingService.cancelBookingServiceFunction(
      bookingId,
      userId
    );
    if (result.statusCode !== 200) {
      return res.status(result.statusCode).json({
        success: false,
        message: result.message
      });
    }
    return res.status(200).json({
      success: true,
      message: result.message,
      data: result.data
    });
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  createBookingControllerFunction,
  getUserBookingsControllerFunction,
  cancelBookingControllerFunction
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post(
  "/",
  auth_middleware_default(),
  bookingController.createBookingControllerFunction
);
router3.get(
  "/",
  auth_middleware_default(),
  bookingController.getUserBookingsControllerFunction
);
router3.patch(
  "/:id/cancel",
  auth_middleware_default(),
  bookingController.cancelBookingControllerFunction
);
var bookingRoute = router3;

// src/utils/appError.ts
var AppError = class extends Error {
  statusCode;
  isOperational;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
};
var appError_default = AppError;

// src/middleware/error.middleware.ts
var errorHandler = (error, req, res, next) => {
  console.error(error);
  let statusCode = 500;
  let message = "Internal server error";
  if (error instanceof appError_default) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof Error && "statusCode" in error && typeof error.statusCode === "number") {
    statusCode = error.statusCode;
    if (statusCode < 500) {
      message = error.message;
    }
  }
  res.status(statusCode).json({
    success: false,
    message
  });
};
var error_middleware_default = errorHandler;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to EventHive API",
    author: "Nusrat"
  });
});
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.use((req, res, next) => {
  const error = new Error("Route not found");
  error.statusCode = 404;
  next(error);
});
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var startServer = async () => {
  await initDatabase();
  app_default.listen(config_default.port, () => {
    console.log(`EventHive server running on port ${config_default.port}`);
  });
};
startServer();
//# sourceMappingURL=server.js.map