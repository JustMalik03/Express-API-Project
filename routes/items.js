const express = require("express");
const Database = require("better-sqlite3");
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

router.use((req, res, next) => {
  const date = new Date().toISOString();
  console.log(`${req.method} ${req.url} - ${date}`);
  next();
});

router.get("/items", (req, res, next) => {
  try {
    const { type, tag, sort, search} = req.query;
    const page = Number(req.query.page), limit = Number(req.query.limit)

    let sortClause = "";

    let limitClause = "",
      offsetClause = "";

    let error;

    const pageExists = typeof page !== undefined, limitExists = typeof limit !== undefined

    if((pageExists && page < 0) || (limitExists && limit < 0)){
      error = new Error("Page and limit query must be a positive integer");
      error.statusCode = 400;
      throw error;
    }
    
    if(limitExists && limit > 50){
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

    const allItems = db.prepare(
      `SELECT * FROM items ${sortClause} ${paginationClause}`,
    );

    let filteredItems = allItems.all();

    if (search) {
      console.log(filteredItems);
      filteredItems = filteredItems.filter((item) =>
        item.title.includes(search),
      );
      return res.json(filteredItems);
    }

    if (type)
      filteredItems = filteredItems.filter((item) => item.type === type);

    if (tag)
      filteredItems = filteredItems.filter((item) => item.tag.includes(tag));

    res.json(filteredItems);
  } catch (error) {
    next(error);
  }
});

router.get("/items/:id", (req, res) => {
  const id = Number(req.params.id);

  const item = db.prepare(`SELECT * FROM items WHERE id = ?`).get(id);

  if (item) return res.send(item);

  const error = new Error("Item does not exist");
  error.statusCode = 404;
  throw error;
});

router.get("/stats", (req, res, next) => {
  try {
    let notes = 0,
      links = 0;

    const items = db.prepare(`SELECT type FROM items`).all();

    items.forEach((item) => {
      if (item.type === "note") notes++;
      else if (item.type === "link") links++;
    });

    res.json({
      message: `There are ${notes} note(s) and ${links} link(s) in the vault`,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/items", (req, res, next) => {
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

    res.status(201).json(newItem);
  } catch (error) {
    next(error);
  }
});

router.put("/items/:id", (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const items = db.prepare(`SELECT * FROM items`).all();

    const idx = items.findIndex((item) => item.id === id);

    let error;

    if (idx === -1) {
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

    const values = [...Object.values(updatedItem), id];

    const update = db.prepare(`UPDATE items SET ${setClause} WHERE id = ?`);

    update.run(values);

    res.status(200).json(updatedItem);
  } catch (error) {
    next(error);
  }
});

router.delete("/items/:id", (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const items = db.prepare(`SELECT * FROM items`).all();

    const idx = items.findIndex((item) => item.id === id);
    const item = items[idx];

    if (idx === -1) {
      const error = new Error("Item does not exist");
      error.statusCode = 404;
      throw error;
    }

    db.prepare(`DELETE FROM items WHERE id = ?`).run(id);

    res.status(200).json({ item, message: "Item successfully deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
