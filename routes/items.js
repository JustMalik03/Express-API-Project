const express = require("express");

const router = express.Router();

const items = [
  {
    id: 1,
    title: "Week 1 Tasks",
    type: "note",
    content: "Building a simple express API",
    tag: ["study"],
  },
  {
    id: 2,
    title: "Random Link",
    type: "link",
    content: "https://randomlink.com",
    tag: ["miscallaneous"],
  },
  {
    id: 3,
    title: "Link to To-Do List App",
    type: "link",
    content: "https://todoapp.com",
    tag: ["reference"],
  },
  {
    id: 4,
    title: "Hashmap Practice",
    type: "note",
    content: "Remember to complete course on Hashmaps",
    tag: ["study", "dsa"],
  },
];

const allowedTypes = ["link", "note"];

router.use((req, res, next) => {
  const date = new Date().toISOString();
  console.log(`${req.method} ${req.url} - ${date}`);
  next();
});

router.get("/items", (req, res) => {
  const type = req.query.type;
  const tag = req.query.tag;

  let filteredItems = items;

  if (type) filteredItems = filteredItems.filter((item) => item.type === type);

  if (tag)  filteredItems = filteredItems.filter((item) => item.tag.includes(tag));

  res.json(filteredItems);
});

router.get("/items/:id", (req, res) => {
  const id = Number(req.params.id);

  items.forEach((item) => {
    if (item.id === id) {
      return res.send(item);
    }
  });

  return res.status(404).json({ error: "Item not found" });
});

router.get("/stats", (req, res) => {
  let notes = 0,
    links = 0;

  items.forEach((item) => {
    if (item.type === "note") notes++;
    else if (item.type === "link") links++;
  });

  res.json({
    message: `There are ${notes} notes and ${links} links in this array`,
  });
});

router.post("/items", (req, res) => {
  const { title, type, content } = req.body;

  if (!title || !type || !content)
    return res.status(400).json({ message: "Missing required fields" });

  const validType = allowedTypes.includes(type);
  const validContent =
    type === "note" || (type === "link" && /^http/.test(content));

  if (title.length >= 100)
    return res
      .status(400)
      .json({ error: "Title must be less than 100 characters" });

  if (!validType)
    return res.status(400).json({ error: "Type must be a link or note" });

  if (!validContent)
    return res
      .status(400)
      .json({ error: "Content with a link type must start with http" });

  const id = items.length + 1;
  const newItem = {
    id,
    title,
    type,
    content,
  };

  res.status(201).json(newItem);
});

router.put("/items/:id", (req, res) => {
  const id = Number(req.params.id);
  const idx = items.findIndex((item) => item.id === id);

  if (idx === -1) return res.status(404).json({ error: "Item does not exist" });

  const { title, type, content } = req.body;

  const validType = type === "note" || type === "link";
  const validContent =
    type === "note" || (type === "link" && /^http/.test(content));

  if (title.length >= 100)
    return res
      .status(400)
      .json({ error: "Title must be less than 100 characters" });

  if (!validType)
    return res.status(400).json({ error: "Type must be a link or note" });

  if (!validContent)
    return res
      .status(400)
      .json({ error: "Content with a link type must start with http" });

  const updatedItem = {
    id,
    title,
    type,
    content,
  };

  res.status(200).json(updatedItem);
});

router.delete("/items/:id", (req, res) => {
  const id = Number(req.params.id);
  const idx = items.findIndex((item) => item.id === id);
  const item = items[idx];

  if (idx === -1) return res.status(404).json({ error: "Item does not exist" });

  return res.status(200).json({ item, message: "Item successfully deleted" });
});

module.exports = router;
