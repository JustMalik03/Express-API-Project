require("dotenv").config()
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

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500
  res.status(statusCode).json({message: err.message || "Something went wrong"})
});


