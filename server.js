require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI_SCORES;
if (!MONGODB_URI) {
    console.error('ERROR: MONGODB_URI_SCORES is not defined in .env');
    process.exit(1);
}

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Successfully connected to Audio MongoDB Database');
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
  });

// Score Mongoose Schema
const ScoreSchema = new mongoose.Schema({
    nickname: { type: String, required: true }, // Changed from name
    score: { type: Number, required: true },
    gameType: { type: String, required: true, enum: ['PLUS', 'LISTEN'] }, // Added enum for safety
    createdAt: { type: Date, default: Date.now },
});
const Score = mongoose.model('Score', ScoreSchema);

// API Routes

// Health check endpoint
app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'Score API' });
});

// GET /scores/top - Fetch top 10 scores
app.get('/scores/top', async (req, res) => {
    try {
        const query = req.query.gameType ? { gameType: req.query.gameType } : {};

        const topScores = await Score.find(query)
            .sort({ score: -1, createdAt: 1 })
            .limit(10)
            .select('nickname score gameType createdAt -_id'); // Selecting nickname
        res.status(200).json(topScores);
    } catch (error) {
        console.error('Error fetching scores:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// POST /scores - Submit a new score
app.post('/scores', async (req, res) => {
    try {
        const { nickname, score, gameType } = req.body;

        if (!nickname || score === undefined || !gameType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const newScore = new Score({ nickname, score, gameType });
        await newScore.save();
        
        res.status(201).json({ message: 'Score saved successfully' });
    } catch (error) {
        // This will catch Enum validation errors (e.g., if gameType isn't PLUS or LISTEN)
        console.error('Error saving score:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Score API service running on port ${PORT}`);
});
