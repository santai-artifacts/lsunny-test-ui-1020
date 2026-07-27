import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory storage (in production, use a database)
let habits = [];
let completions = {};

// Routes
app.get('/api/habits', (req, res) => {
  res.json(habits);
});

app.post('/api/habits', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Habit name is required' });
  }

  const habit = {
    id: Date.now(),
    name: name.trim(),
    createdDate: new Date().toISOString().split('T')[0]
  };

  habits.push(habit);
  res.status(201).json(habit);
});

app.delete('/api/habits/:id', (req, res) => {
  const habitId = parseInt(req.params.id);
  habits = habits.filter(h => h.id !== habitId);

  // Clean up completions for deleted habit
  Object.keys(completions).forEach(key => {
    if (key.endsWith(`_${habitId}`)) {
      delete completions[key];
    }
  });

  res.json({ success: true });
});

app.get('/api/completions', (req, res) => {
  res.json(completions);
});

app.post('/api/completions', (req, res) => {
  const { date, habitId, completed } = req.body;
  const key = `${date}_${habitId}`;

  if (completed) {
    completions[key] = true;
  } else {
    delete completions[key];
  }

  res.json({ success: true });
});

app.get('/api/stats', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const longestStreak = habits.length > 0
    ? Math.max(...habits.map(h => calculateStreak(h.id, today)))
    : 0;

  const todayDone = habits.filter(h => completions[`${today}_${h.id}`]).length;

  res.json({
    totalHabits: habits.length,
    longestStreak,
    todayDone
  });
});

// Helper function to calculate streak
function calculateStreak(habitId, fromDate) {
  let streak = 0;
  let date = new Date(fromDate + 'T00:00:00');

  while (true) {
    const dateStr = date.toISOString().split('T')[0];
    const key = `${dateStr}_${habitId}`;

    if (completions[key]) {
      streak++;
      date.setDate(date.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Habit Tracker server running on http://localhost:${PORT}`);
});
