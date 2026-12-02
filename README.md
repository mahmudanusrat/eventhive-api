# EventHive API

EventHive is an event management and ticket booking REST API built with Node.js, TypeScript, Express.js, and PostgreSQL.

## Features

- User registration and login
- JWT-based authentication
- Role-based authorization (Attendee and Organizer)
- Create, view, update, and delete events
- Search events by title and description
- Book event tickets
- Cancel bookings
- Automatic seat availability management
- Centralized error handling

## Technologies Used

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- node-postgres (`pg`)
- JSON Web Token (`jsonwebtoken`)
- bcrypt
- dotenv

## Installation

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Go to the project directory:

```bash
cd eventhive-api
```

Install dependencies:

```bash
npm install
```

## Environment Variables

Create a `.env` file in the project root and configure:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
```

Never commit your `.env` file.

## Database Setup

Create a PostgreSQL database and execute the SQL statements in `schema.sql`.

Make sure `DATABASE_URL` points to your database.

## Run the Project

Development mode:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Production mode:

```bash
npm start
```

## API Base URL

Local:

```text
http://localhost:5000/api/v1
```

Deployed:

```text
YOUR_DEPLOYED_API_URL/api/v1
```

## API Endpoints

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/signup` | Public |
| POST | `/auth/login` | Public |

### Events

| Method | Endpoint | Access |
|---|---|---|
| POST | `/events` | Organizer |
| GET | `/events` | Public |
| GET | `/events/:id` | Public |
| PATCH | `/events/:id` | Event Owner (Organizer) |
| DELETE | `/events/:id` | Event Owner (Organizer) |

### Bookings

| Method | Endpoint | Access |
|---|---|---|
| POST | `/bookings` | Authenticated User |
| GET | `/bookings` | Authenticated User |
| PATCH | `/bookings/:id/cancel` | Booking Owner |

## Authentication

Protected endpoints require a JWT token in the Authorization header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

## Error Handling

The API returns consistent JSON responses.

Success:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Error message"
}
```

## Project Links

- GitHub Repository: (https://github.com/mahmudanusrat/eventhive-api)
- Live API: (https://my-eventhive-api.vercel.app)
- Interview Video: (https://drive.google.com/file/d/1BPFv4d4VKmA1Ze3tCNzYppn-HeeXOGRT/view)
