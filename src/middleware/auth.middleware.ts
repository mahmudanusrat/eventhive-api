import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import config from "../config";
import type { AuthTokenPayload, UserRole } from "../types";

const auth = (...requiredRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: "You are not authorized",
        });
      }

      const token = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : authHeader.trim();

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Invalid authorization token",
        });
      }

      const decode = jwt.verify(token, config.jwt_secret as string);

      if (
        typeof decode !== "object" ||
        decode === null ||
        typeof decode.id !== "number" ||
        !Number.isInteger(decode.id) ||
        decode.id <= 0 ||
        !["attendee", "organizer"].includes(decode.role as string)
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid token payload",
        });
      }

      const user = decode as AuthTokenPayload;

      req.user = {
        id: user.id,
        role: user.role,
      };

      if (
        requiredRoles.length > 0 &&
        !requiredRoles.includes(user.role)
      ) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission",
        });
      }

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }
  };
};

export default auth;