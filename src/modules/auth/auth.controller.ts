import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";

const signUp = async (req: Request, res: Response, next: NextFunction) => {
  const result = await authService.signUp(req.body);

  if (result.error === true) {
    return res.status(result.statusCode ?? 500).json({
      success: false,
      message: result.message,
    });
  }
  return res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result.data,
  });
};

const logIn = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    const result = await authService.logIn(email, password);

    if (result.error === true) {
      return res.status(result.statusCode ?? 500).json({
        success: false,
        message: result.message,
      });
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result.data,
    });
  } catch (error: any) {
       next(error);
    }
};

export const authController = {
  signUp,
  logIn,
};
