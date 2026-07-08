import express from "express";
import cors from "cors";
import { prisma } from "./prisma";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

function generate_join_code() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

app.post("/games", async (req, res) => {
  try {
    const { name, host } = req.body;

    if (!name || !host) {
      return res.status(400).json({
        error: "Game name and host required."
      });
    }

    const game = await prisma.game.create({
      data: {
        name,
        host,
        joinCode: generate_join_code()
      }
    });

    res.status(201).json(game)
  } catch {
    res.status(500).json({
      error: "Failed to create game."
    });
  }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});