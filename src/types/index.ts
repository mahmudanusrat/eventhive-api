export type UserRole = "attendee" | "organizer";

export interface ISignUp {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface IEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}
export interface ICreateEvent {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

export interface EventWithOrganizer extends IEvent {
  organizer: {
    id: number;
    name: string;
    email: string
  };
}

export interface AuthTokenPayload {
  id: number;
  email: string;
  role: UserRole;
}

export interface ICreateBooking {
  event_id: number;
  tickets_booked: number;
}