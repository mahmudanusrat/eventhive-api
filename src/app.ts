import type { Request, Response } from "express";
import express from "express";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";
import errorHandler from "./middleware/error.middleware";

const app = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

// Test route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to EventHive API",
    author: "Nusrat",
  });
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.use((req, res, next) => {
  const error = new Error("Route not found") as Error & {
    statusCode: number;
  };

  error.statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
