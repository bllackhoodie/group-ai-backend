const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const OpenAI = require("openai");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Simple in-memory room history (resets when server restarts)
const rooms = {}; 
// rooms[roomId] = [ { role: "user"|"assistant"|"system", content: "..." }, ...]

app.post("/api/chat", async (req, res) => {
  try {
    const { roomId, userMessage, userName } = req.body;

    if (!roomId || !userMessage) {
      return res.status(400).json({ error: "roomId and userMessage are required" });
    }

    if (!rooms[roomId]) {
      rooms[roomId] = [
        {
          role: "system",
          content:
            "You are an AI assistant inside a shared group chat room. Multiple humans are talking to you. Address people by name when possible and keep answers concise and helpful.",
        },
      ];
    }

    const name = userName || "User";

    rooms[roomId].push({
      role: "user",
      content: `${name}: ${userMessage}`,
    });

    const contextMessages = rooms[roomId].slice(-30);

    const completion = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: contextMessages,
    });

    const assistantReply = completion.choices[0].message.content;

    rooms[roomId].push({
      role: "assistant",
      content: assistantReply,
    });

    res.json({ reply: assistantReply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error contacting OpenAI" });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API server listening on port ${PORT}`);
});
