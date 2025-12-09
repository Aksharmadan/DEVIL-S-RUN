const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// simple in-memory leaderboard
let scores = [];

// helper: add / sort / trim
function addScore(name, score) {
    const s = {
        name: name && name.trim() ? name.trim().slice(0, 20) : "Player",
        score: Math.floor(score),
        createdAt: new Date().toISOString(),
    };
    scores.push(s);
    scores.sort((a, b) => b.score - a.score);
    scores = scores.slice(0, 50);
    return s;
}

app.get("/", (req, res) => {
    res.json({ ok: true, message: "Devils Run backend running" });
});

app.get("/highscores", (req, res) => {
    res.json(scores);
});

app.post("/score", (req, res) => {
    const { name, score } = req.body || {};
    if (typeof score !== "number" || !Number.isFinite(score)) {
        return res.status(400).json({ ok: false, error: "Score must be a number" });
    }
    const saved = addScore(name, score);
    res.json({ ok: true, saved, highscores: scores });
});

app.listen(PORT, () => {
    console.log(`Devils Run backend listening on http://localhost:${PORT}`);
});