import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth.middleware";

const router = Router();

router.post(
  "/",
  auth(),
  bookingController.createBookingControllerFunction
);
router.get(
  "/",
  auth(),
  bookingController.getUserBookingsControllerFunction
);
router.patch(
  "/:id/cancel",
  auth(),
  bookingController.cancelBookingControllerFunction);
  
export const bookingRoute = router;