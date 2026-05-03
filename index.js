const express = require("express");
const Redis = require("ioredis");
const fs = require("fs");
const path = require("path");

const app = express();
const redis = new Redis(); // connects to localhost:6379 by default

// GET /data — checks Redis cache first
app.get("/data", async (req, res) => {
  const cacheKey = "my_data";

  const cached = await redis.get(cacheKey);
  if (cached) {
    return res.json({
      source: "redis cache",
      data: JSON.parse(cached),
    });
  }

  const freshData = {
    id: 1,
    message: "Hello from Node.js + Redis!",
    timestamp: new Date().toISOString(),
  };

  // Store in Redis with 30 second TTL
  await redis.set(cacheKey, JSON.stringify(freshData), "EX", 30);

  return res.json({
    source: "fresh data",
    data: freshData,
  });
});

// GET /products — reads from file first, then caches in Redis
app.get("/products", async (req, res) => {
  const cacheKey = "products_data";

  const start = Date.now();

  const cached = await redis.get(cacheKey);
  if (cached) {
    const timeTaken = Date.now() - start;
    return res.json({
      source: "redis cache",
      timeTakenMs: timeTaken,
      totalItems: JSON.parse(cached).length,
      data: JSON.parse(cached),
    });
  }

  // Read from file (simulates slow DB call)
  const filePath = path.join(__dirname, "products.json");
  const fileData = fs.readFileSync(filePath, "utf-8");
  const products = JSON.parse(fileData);

  // Store in Redis with 60 second TTL
  await redis.set(cacheKey, JSON.stringify(products), "EX", 60);

  const timeTaken = Date.now() - start;
  return res.json({
    source: "file (no cache)",
    timeTakenMs: timeTaken,
    totalItems: products.length,
    data: products,
  });
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
