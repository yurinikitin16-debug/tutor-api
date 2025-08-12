const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET all lessons with student
router.get('/', async (req, res) => {
    try {
        const response = await supabase.get('lesson', '?select=*,student(*)');
        res.json(response.data);
    } catch (err) {
        res.sendStatus(500);
    }
});

// GET today's lessons (is_active only)
router.get('/today', async (req, res) => {
    try {
        const jsDay = new Date().getDay();
        const currentDay = jsDay === 0 ? 7 : jsDay;
        const params = `?day=eq.${currentDay}&is_active=eq.true&select=lesson_start,lesson_end,student(name,surname,link)`;
        const response = await supabase.get('lesson', params);

        const cleaned = response.data.map(item => ({
            start: item.lesson_start,
            end: item.lesson_end,
            name: item.student.name,
            surname: item.student.surname,
            link: item.student.link || null
        }));

        res.json(cleaned);
    } catch (err) {
        res.sendStatus(500);
    }
});

// GET /api/lessons/day/:day/summary  (day: 1..7, 1=Mon ... 7=Sun)
router.get('/day/:day/summary', async (req, res) => {
    try {
        const day = Number(req.params.day);
        if (!Number.isInteger(day) || day < 1 || day > 7)
            return res.status(400).json({ message: 'day must be 1..7' });

        const params =
            `?day=eq.${day}` +
            `&select=id,student_id,is_active,lesson_start,lesson_end,student(name,surname,link,color)`;

        const { data } = await supabase.get('lesson', params);

        const cleaned = data.filter(x => x.student).map(x => ({
            id: x.id,
            student_id: x.student_id,
            is_active: x.is_active,
            start: x.lesson_start,
            end: x.lesson_end,
            name: x.student.name,
            surname: x.student.surname,
            link: x.student.link || null,
            color: x.student.color || null
        }));

        res.json(cleaned);
    } catch (err) {
        const status = err.response?.status || 500;
        res.status(status).json(err.response?.data || { message: err.message });
    }
});

// POST new lesson
router.post('/', async (req, res) => {
    try {
        const payload = { ...req.body };
        // важливо: не відправляємо сервісним колонкам значення
        delete payload.id;
        delete payload.created_at;

        const { data } = await supabase.post('lesson', payload);
        res.status(201).json(Array.isArray(data) ? data[0] : data);
    } catch (err) {
        const status = err.response?.status || 500;
        const detail = err.response?.data || { message: err.message };
        console.error('POST /lesson failed:', JSON.stringify(detail, null, 2));
        res.status(status).json(detail);
    }
});

// DELETE lesson
router.delete('/:id', async (req, res) => {
    try {
        await supabase.remove('lesson', `id=eq.${req.params.id}`);
        res.sendStatus(204);
    } catch (err) {
        res.sendStatus(500);
    }
});

router.patch('/:id', async (req, res) => {
    try {
        const { data } = await supabase.patch('lesson', `id=eq.${req.params.id}`, req.body);
        res.json(Array.isArray(data) ? data[0] : data);
    } catch (err) {
        const status = err.response?.status || 500;
        res.status(status).json(err.response?.data || { message: err.message });
    }
});

module.exports = router;
