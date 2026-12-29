const express = require("express");

const app = express();

const items = [
  {
    id: 1,
    title: "Week 1 Tasks",
    type: "note",
    content: "Building a simple express API",
  },
  {
    id: 2,
    title: "Random Link",
    type: "link",
    content: "https://randomlink.com",
  },
  {
    id: 3,
    title: "Link to To-Do List App",
    type: "link",
    content: "https://todoapp.com",
  },
  {
    id: 4,
    title: "Fix Commit Bug",
    type: "note",
    content: "Remember to debug the previous commit",
  },
];

app.listen(3000, () => {
  console.log("Server running on port 3000...");
});

app.get("/", (req, res) => {
  res.send({ message: "CloudVault API is running" });
});

app.get("/api/items", (req, res) => {
  const type = req.query.type;

  if (!type) return res.json(items);

  const filteredItems = items.filter((item) => item.type === type);

  res.json(filteredItems);
});

app.get("/api/items/:id", (req, res) => {
  const id = Number(req.params.id);

  items.forEach((item) => {
    if (item.id === id) {
      return res.send(item);
    }
  });

  return res.status(404).json({ error: "Item not found" });
});

app.get("/api/stats", (req, res) => {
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
