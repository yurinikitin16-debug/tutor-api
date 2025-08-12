const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET all students with lessons
router.get('/', async (req, res) => {
    try {
        const response = await supabase.get('student', '?select=*,lesson(*)');
        res.json(response.data);
    } catch (err) {
        res.sendStatus(500);
    }
});

// POST new student
router.post('/', async (req, res) => {
    try {
        const { data } = await supabase.post('student', req.body);
        // Supabase поверне масив із одним елементом
        res.status(201).json(Array.isArray(data) ? data[0] : data);
    } catch (err) {
        const status = err.response?.status || 500;
        const detail = err.response?.data || { message: err.message };
        console.error('POST /student failed:', status, detail);
        res.status(status).json(detail);
    }
});

router.patch('/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { data } = await supabase.patch('student', `id=eq.${id}`, req.body);
        res.json(Array.isArray(data) ? data[0] : data);
    } catch (err) {
        const status = err.response?.status || 500;
        res.status(status).json(err.response?.data || { message: err.message });
    }
});

// DELETE student
router.delete('/:id', async (req, res) => {
    try {
        await supabase.remove('student', `id=eq.${req.params.id}`);
        res.sendStatus(204);
    } catch (err) {
        res.sendStatus(500);
    }
});

module.exports = router;
