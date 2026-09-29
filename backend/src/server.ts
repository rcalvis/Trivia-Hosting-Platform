import express from "express";
import cors from "cors";
import { prisma } from "./prisma";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

function generate_join_code() {
  // TODO: Add checking to ensure that join code is not already used in the database.
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

// Host creates new trivia game with name of trivia and host's username.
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
  } catch(err) {
    console.log(err);
    res.status(500).json({
      error: "Failed to create game."
    });
  }
});

// Confirm joining game through join code.
app.get("/games/:joinCode", async (req, res) => {
    try {
      const { joinCode } = req.params;

      const game = await prisma.game.findUnique({
        where: { joinCode },
        include: { teams: true }
      });

      if (!game) {
        return res.status(404).json({
          error: "Game not found."
        });
      }

      res.json(game);
    } catch(err) {
      console.log(err);
      res.status(500).json({
        error: "Failed to join game."
      });
    }
});

// Add team to a trivia game through game code.
app.post("/games/:joinCode/teams", async (req, res) => {
  try{
    const { joinCode } = req.params;
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        error: "Team name is required."
      });
    }

    const game = await prisma.game.findUnique({
      where: { joinCode },
    });

    if (!game) {
      return res.status(404).json({
        error: "Game not found."
      });
    }

    const team = await prisma.team.create({
      data: {
        name,
        gameId: game.id
      }
    });

    res.status(201).json(team);
  } catch(err) {
    console.log(err);
    res.status(500).json({
      error: "Failed to join game."
    });
  }
});

// Create rounds for trivia games.
app.post("/games/:joinCode/rounds", async (req, res) => {
  try{
    const { joinCode } = req.params;
    const { title, createdBy } = req.body;

    if (!title || !createdBy) {
      return res.status(400).json({
        error: "Round title and host username required."
      });
    }

    const game = await prisma.game.findUnique({
      where: { joinCode }
    });

    if (!game) {
      return res.status(404).json({
        error: "Game not found."
      });
    }

    const round = await prisma.round.create({
      data: {
        title,
        createdBy,
        gameId: game.id
      }
    });

    res.status(201).json(round)
  } catch(err) {
    console.log(err);
    res.status(500).json({
      error: "Failed to create round."
    });
  }
});

// Create questions for rounds.
app.post("/rounds/:roundId/questions", async (req, res) => {
  try {
    const { roundId } = req.params;
    const { prompt, points } = req.body;

    if (!prompt) {
      return res.status(400).json({
        error: "Question prompt cannot be empty."
      });
    }

    const question = await prisma.question.create({
      data: {
        prompt,
        points: points ?? 1,
        roundId: Number(roundId)
      }
    });

    res.status(201).json(question);
  } catch(err) {
    console.log(err);
    res.status(500).json({
      error: "Failed to create question."
    });
  }
});

// Submit an answer to a question from a team.
app.post("/questions/:questionId/submissions", async (req, res) => {
  try{  
    const { questionId } = req.params;
    const { answer, teamId } = req.body;

    const questionIdNumber = Number(questionId);
    const teamIdNumber = Number(teamId);

    if (Number.isNaN(questionIdNumber)) {
      return res.status(400).json({
        error: "Invalid question ID."
      });
    }

    if (Number.isNaN(teamIdNumber)) {
      return res.status(400).json({
        error: "Invalid team ID."
      });
    }

    if (!answer) {
      return res.status(400).json({
        error: "Answer cannot be empty."
      });
    }

    const question = await prisma.question.findUnique({
      where: {id: questionIdNumber}
    });

    if (!question) {
      return res.status(404).json({
        error: "Question not found."
      });
    }

    const submission = await prisma.await.create({
      data: {
        answer,
        questionId: questionIdNumber,
        teamId: teamIdNumber
      }
    });

    res.status(201).json(submission);
  } catch(err) {
    console.log(err);
    res.status(500).json({
      error: "Failed to create submission."
    });
  }
});

// Delete a game from database.
// TODO: Test!!!
app.delete("/games/deleteGame/:gameId", async (req, res) => {
  try{
    const { gameId } = req.params;

    if (!gameId) {
      return res.status(400).json({
        error: "No game ID in request."
      });
    }

    const game = await prisma.game.findUnique({
      where: {id: gameId}
    });

    if (!game) {
      return res.status(400).json({
      error: "Game not found."
      });
    }

    prisma.game.delete({
      where: {id: gameId}
    })

  } catch(err) {
    console.log(err);
    res.status(500).json({
      error: "Failed to delete game."
    });
  }
});


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});