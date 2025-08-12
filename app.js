require('dotenv').config();
const express = require('express');
const cors = require('cors');

const studentsRoutes = require('./routes/students');
const lessonsRoutes = require('./routes/lessons');
const reviewsRoutes = require('./routes/review');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/students', studentsRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/review', reviewsRoutes);

// Server
app.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`);
});
