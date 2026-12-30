const express = require("express");
const itemRouter = require("./routes/items")


const app = express();
app.use(express.json());
app.use("/api", itemRouter);

app.get("/", (req, res) => {
  res.send({ message: "CloudVault API is running" });
});

app.listen(3000, () => {
  console.log("Server running on port 3000...");
});

