import jwt, { type SignOptions } from "jsonwebtoken";
import type { ISignUp, IUser } from "../../types";
import bcrypt from "bcrypt";
import config from "../../config";
import { authRepository } from "./auth.repository";

const signUp = async (payLoad: ISignUp) => {
  const { name, email, password,role } = payLoad;

  if (!name || !email || !password) {
    return {
      error: true,
      statusCode: 400,
      message: "Name, email and password are required",
    };
  }
   if (
    role !== undefined &&
    role !== "attendee" &&
    role !== "organizer"
  ) {
    return {
      error: true,
      statusCode: 400,
      message: "Role must be attendee or organizer",
    };
  }
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailRegex.test(email)) {
  return {
    error: true,
    statusCode: 400,
    message: "Invalid email format",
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
      data: result,
    };
  } catch (error: any) {
    if (error.code === "23505") {
      return {
        error: true,
        statusCode: 409,
        message: "Email already registered",
      };
    }

    return {
      error: true,
      statusCode: 500,
      message: "Internal Server Error",
    };
  }
};

const logIn = async (email: string, password: string) => {
  if (!email || !password) {
    return {
      error: true,
      statusCode: 400,
      message: "Email and password are required",
    };
  }

  const user: IUser | undefined =
    await authRepository.findUserByEmailRepositoryFunction(email);

  if (!user) {
    return {
      error: true,
      statusCode: 401,
      message: "Invalid email or password",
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
      message: "Invalid email or password",
    };
  }

  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  const token = jwt.sign(
    jwtPayload,
    config.jwt_secret as string,
    {
      expiresIn: config.jwt_expires_in as NonNullable<
        SignOptions["expiresIn"]
      >,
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
        role: user.role,
      },
    },
  };
};

export const authService = {
  signUp,
  logIn,
};