# Express API
<p align="left">
  <img src="https://img.shields.io/badge/github-repo-blue?logo=github">
  <img src="https://img.shields.io/badge/npm-12.0.2-blue">
</p>
This repository was created in order to create a secure Express API using Nodejs and Expressjs

## Setup Instructions

1. Open a terminal and run the following command to install dependencies
```javascript
npm install
```
2. Create a `.env` file in your root folder of your project and follow the formatting shown in the `.env.example` file.

3. In that same terminal run the following commands to start the project
```javascript
node db.js
npm run dev
```
## API Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/auth/register` | Register a new user account | No |
| `POST` | `/auth/login` | Authenticate user and receive a JWT token | No |
| `GET` | `/items` | Retrieve all items for the authenticated user | Yes |
| `GET` | `/items/:id` | Retrieve a single item by its ID | Yes |
| `POST` | `/items` | Create a new link or note item | Yes |
| `PUT` | `/items/:id` | Update an existing item by its ID | Yes |
| `DELETE` | `/items/:id` | Delete an existing item by its ID | Yes |
| `GET` | `/stats` | Get a count of saved notes and links | Yes |

---

## Authentication

Protected routes require a valid JWT token passed via the `authenticate` middleware (typically in the `Authorization` header as `Bearer <token>`). Tokens expire after **1 hour**.

### `POST /auth/register`
Creates a new user account.

#### Request Body

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `email` | `string` | Yes | Valid, unique email address |
| `password` | `string` | Yes | Password (minimum 8 characters) |

---

### `POST /auth/login`
Authenticates an existing user and returns a JWT token, user ID, and email.

#### Request Body

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `email` | `string` | Yes | Registered email address |
| `password` | `string` | Yes | Account password |

---

## Items & Stats

### `GET /items`
Retrieves saved items belonging to the authenticated user. Supports filtering, sorting, and pagination via query parameters.

#### Query Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `type` | `string` | No | Filter by item type (`"link"` \| `"note"`) |
| `tag` | `string` | No | Filter items containing a specific tag |
| `search` | `string` | No | Filter items whose title includes the search string |
| `sort` | `string` | No | Sort order by creation date (`"newest"` \| `"oldest"`) |
| `page` | `integer` | No | Page number for pagination (must be a positive integer) |
| `limit` | `integer` | No | Number of items per page (positive integer, max `50`) |

---

### `GET /items/:id`
Retrieves a single item matching the provided `:id` for the authenticated user.

#### Path Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `integer` | Yes | Unique ID of the item |

---

### `POST /items`
Creates a new item (`link` or `note`) for the authenticated user.

#### Request Body

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `title` | `string` | Yes | Title of the item (must be under 100 characters) |
| `type` | `string` | Yes | Item category (`"link"` \| `"note"`) |
| `content` | `string` | Yes | Note text, or a valid URL starting with `http` if `type` is `"link"` |
| `tag` | `string[]` | Yes | Array of tag strings associated with the item |

---

### `PUT /items/:id`
Replaces the fields of an existing item matching `:id`.

#### Path Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `integer` | Yes | Unique ID of the item to update |

#### Request Body

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `title` | `string` | Yes | Updated title (must be under 100 characters) |
| `type` | `string` | Yes | Updated category (`"link"` \| `"note"`) |
| `content` | `string` | Yes | Updated note text, or URL starting with `http` if `type` is `"link"` |
| `tag` | `string[]` | Yes | Updated array of tag strings |

---

### `DELETE /items/:id`
Deletes an existing item matching `:id` and returns the deleted record.

#### Path Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `integer` | Yes | Unique ID of the item to delete |

---

### `GET /stats`
Returns a summary message with the total count of `note` and `link` items owned by the authenticated user.

---

## HTTP Status Codes

| Code | Status | Description |
| :--- | :--- | :--- |
| `200` | OK | Request succeeded (GET, PUT, DELETE, or Login) |
| `201` | Created | User registered or new item created |
| `400` | Bad Request | Validation failed, missing fields, invalid credentials, or bad query limits |
| `401` | Unauthorized | Invalid or expired token |
| `404` | Not Found | Item with the specified ID does not exist |

## Internship

This project was built during the remote [Node.js internship](https://www.skill-me-intern.in/internships/nodejs-backend?utm_source=github&utm_medium=readme&utm_campaign=project_readme) at [SkillMe](https://www.skill-me-intern.in/?utm_source=github&utm_medium=readme). Each weekly milestone was reviewed and approved by the SkillMe team.

[![SkillMe Node.js internship](https://img.shields.io/static/v1?label=SkillMe&message=Node.js%20internship&color=4f46e5)](https://www.skill-me-intern.in/portfolio.html?student_id=5130)

Verified Proof of Work: https://www.skill-me-intern.in/portfolio.html?student_id=5130
