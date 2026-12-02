import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router();

router.post("/signup",authController.signUp ) 
router.post("/login",authController.logIn ) 

export const authRoute = router;
