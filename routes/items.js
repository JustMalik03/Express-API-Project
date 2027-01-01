const express = require("express");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authenticate = require("../authenticate");
const { rateLimit } = require("express-rate-limit");
const db = new Database("vault.db");

const router = express.Router();

const allowedTypes = ["link", "note"];

const validateItem = (title, type, content, tag) => {
  if (
    title.trim().length >= 100 ||
    !allowedTypes.includes(type) ||
    (type === "link" && !/^http/.test(content)) ||
    !Array.isArray(tag)
  )
    return false;

  return true;
};

const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  limit: 5,
  skipSuccessfulRequests: true,
  message: {error: "Too many login attempts from this IP, Please try again in 5 minutes"}
})

const itemLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {error: "Too many requests from this IP, Please try again later"}
})

router.use((req, res, next) => {
  const date = new Date().toISOString();
  console.log(`${req.method} ${req.url} - ${date}`);
  next();
});

router.get("/items", authenticate, itemLimiter, (req, res, next) => {
  try {
    const { type, tag, sort, search } = req.query;
    const page = Number(req.query.page),
      limit = Number(req.query.limit);

    let sortClause = "";

    let limitClause = "",
      offsetClause = "";

    let error;

    const pageExists = typeof page !== undefined,
      limitExists = typeof limit !== undefined;

    if ((pageExists && page < 0) || (limitExists && limit < 0)) {
      error = new Error("Page and limit query must be a positive integer");
      error.statusCode = 400;
      throw error;
    }

    if (limitExists && limit > 50) {
      error = new Error("Limit cannot exceed 50");
      error.statusCode = 400;
      throw error;
    }

    if (limit) limitClause = `LIMIT ${limit} `;

    if (page && limit)
      offsetClause = `OFFSET ${(Number(page) - 1) * Number(limit)} `;

    const paginationClause = limitClause + offsetClause;

    if (sort === "newest") sortClause = "ORDER BY created_at DESC";

    if (sort === "oldest") sortClause = "ORDER BY created_at ASC";

    let filteredItems = db
      .prepare(
        `SELECT * FROM items ${sortClause} ${paginationClause} WHERE user_id = ?`,
      )
      .all(req.user.id);

    if (filteredItems.length === 0)
      return res
        .status(200)
        .json({ message: "You have not created any items" });

    if (search) {
      console.log(filteredItems);
      filteredItems = filteredItems.filter((item) =>
        item.title.includes(search),
      );
      return res.json({filteredItems, message: "Item List"});
    }

    if (type)
      filteredItems = filteredItems.filter((item) => item.type === type);

    if (tag)
      filteredItems = filteredItems.filter((item) => item.tag.includes(tag));

    res.json({filteredItems, message: "Item List"});
  } catch (error) {
    next(error);
  }
});

router.get("/items/:id", authenticate, itemLimiter, (req, res) => {
  const id = Number(req.params.id);

  const item = db.prepare(`SELECT * FROM items WHERE id = ? AND user_id = ?`).all(id, Number(req.user.id));

  if(item.length === 0) return res.json({message: "Item does not exist"});

  if (item) return res.json({item, message: "Item Found"});

  const error = new Error("Item does not exist");
  error.statusCode = 404;
  throw error;
});

router.get("/stats", authenticate, itemLimiter, (req, res, next) => {
  try {
    let notes = 0,
      links = 0;

    const items = db.prepare(`SELECT type FROM items WHERE user_id = ?`).all(Number(req.user.id));

    items.forEach((item) => {
      if (item.type === "note") notes++;
      else if (item.type === "link") links++;
    });

    if(notes === 0 && links === 0) return res.json({message: "Your item list is empty"});

    res.json({
      message: `There are ${notes} note(s) and ${links} link(s) in your item list`,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/auth/register", authLimiter, (req, res, next) => {
  try {
    const { email, password } = req.body;

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    let error;

    const user = db
      .prepare("SELECT email FROM users WHERE email = ?")
      .get(email);

    if (user) {
      error = new Error("User already exists");
      error.statusCode = 400;
      throw error;
    }

    if (!emailRegex.test(email)) {
      error = new Error("Please enter a valid email");
      error.statusCode = 400;
      throw error;
    }

    if (password.trim().length < 8) {
      error = new Error("Password must have at least 8 characters");
      error.statusCode = 400;
      throw error;
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const insert = db.prepare(
      `INSERT INTO users (email, passwordHash) VALUES (?, ?)`,
    );

    insert.run(email, passwordHash);

    res.status(201).json({ message: "User has been successfully registered" });
  } catch (error) {
    next(error);
  }
});

router.post("/auth/login", authLimiter, (req, res, next) => {
  try {
    const { email, password } = req.body;
    let error;

    const user = db
      .prepare("SELECT id, email, passwordHash FROM users WHERE email = ?")
      .get(email);

    if (!user) {
      error = new Error("Invalid credentials");
      error.statusCode = 400;
      throw error;
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);

    if (!isMatch) {
      error = new Error("Invalid credentials");
      error.statusCode = 400;
      throw error;
    }

    const id = user.id;
    const loginEmail = user.email;

    const token = jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    delete user.passwordHash;

    res
      .status(200)
      .json({ token, message: "Login Successful", loginEmail, id });
  } catch (error) {
    next(error);
  }
});

router.post("/items", authenticate, itemLimiter, (req, res, next) => {
  try {
    const { title, type, content, tag } = req.body;

    let error;

    if (!title || !type || !content || !tag) {
      error = new Error("Missing required fields");
      error.statusCode = 400;
      throw error;
    }

    if (!validateItem(title, type, content, tag)) {
      error = new Error("Invalid request");
      error.statusCode = 400;
      throw error;
    }

    const newItem = {
      title,
      user_id: req.user.id,
      type,
      content,
      tag: JSON.stringify(tag),
    };

    const keys = Object.keys(newItem);
    const values = Object.values(newItem);

    const placeholders = keys.map(() => `?`).join(", ");

    const columns = keys.join(", ");

    const insert = db.prepare(
      `INSERT INTO items (${columns}) VALUES (${placeholders})`,
    );

    insert.run(...values);

    res.status(201).json({ message: "Item has been created successfully" });
  } catch (error) {
    next(error);
  }
});

router.put("/items/:id", authenticate, itemLimiter, (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const items = db.prepare(`SELECT * FROM items WHERE user_id = ? AND id = ?`).all(Number(req.user.id), id);

    let error;

    if (items.length === 0) {
      error = new Error("Item does not exist");
      error.statusCode = 404;
      throw error;
    }

    const { title, type, content, tag } = req.body;

    if (!validateItem(title, type, content, tag)) {
      error = new Error("Invalid request");
      error.statusCode = 400;
      throw error;
    }
    const updatedItem = {
      title,
      type,
      content,
      tag: JSON.stringify(tag),
    };

    const keys = Object.keys(updatedItem);

    const setClause = keys.map((key) => `${key} = ?`).join(", ");

    const values = [...Object.values(updatedItem), id, Number(req.user.id)];

    const update = db.prepare(`UPDATE items SET ${setClause} WHERE id = ? AND user_id = ?`);

    update.run(values);

    res.status(200).json({message: "Item has been successfully updated"});
  } catch (error) {
    next(error);
  }
});

router.delete("/items/:id", authenticate, itemLimiter, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const user_id = Number(req.user.id)
    const item = db.prepare(`SELECT * FROM items WHERE user_id = ? AND id = ?`).all(user_id, id);

    if (item.length === 0) {
      const error = new Error("Item does not exist");
      error.statusCode = 404;
      throw error;
    }

    db.prepare(`DELETE FROM items WHERE id = ? AND user_id = ?`).run(id, user_id);

    res.status(200).json({ item, message: "Item successfully deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
