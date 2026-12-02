import { pool } from "../../db";
import type { ISignUp, IUser } from "../../types";


const createUserRepositoryFunction = async (
  payload: ISignUp,
  hashedPassword: string
) => {
  const { name, email, role } = payload;

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role ?? "attendee"]
  );

  return result.rows[0];
};


const findUserByEmailRepositoryFunction = async (
  email: string
): Promise<IUser | undefined> => {
  const result = await pool.query<IUser>(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );

  return result.rows[0];
};

export const authRepository = {
  createUserRepositoryFunction,
  findUserByEmailRepositoryFunction,
};