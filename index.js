const express = require("express");
const Redis = require("ioredis");
const fs = require("fs");
const path = require("path");

const app = express();
const redis = new Redis();

app.get("/products", async (req, res) => {
  const cacheKey = "products_data";

  const start = Date.now();

  // Check  the Redis-----
  const cached = await redis.get(cacheKey);

  if (cached) {
    console.log("Cache HIT Data found in Redis");

    const timeTaken = Date.now() - start;

    console.log(`Time taken: ${timeTaken} ms`);

    return res.json({
      source: "redis cache",
      timeTakenMs: timeTaken,
      totalItems: JSON.parse(cached).length,
      data: JSON.parse(cached),
    });
  }

  console.log("Cache MISS - Reading from file");

  // Read from file------
  const filePath = path.join(__dirname, "products.json");
  console.log(`Reading file from: ${filePath}`);

  const fileData = fs.readFileSync(filePath, "utf-8");
  const products = JSON.parse(fileData);

  // Save to Redis======
  await redis.set(cacheKey, JSON.stringify(products), "EX", 60);

  const timeTaken = Date.now() - start;
  console.log(`Time taken: ${timeTaken}`);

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