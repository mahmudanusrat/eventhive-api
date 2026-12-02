import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";

const router = Router();

router.post("/",auth("organizer"), eventController.createEventControllerFunction);
router.get("/", eventController.getAllEventsControllerFunction);
router.get("/:id", eventController.getSingleEventControllerFunction);
router.patch("/:id",auth("organizer"), eventController.updateEventControllerFunction);
router.delete("/:id", auth("organizer"), eventController.deleteEventControllerFunction);

export const eventRoute = router;
