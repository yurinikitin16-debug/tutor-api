const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET /api/review/week?start=YYYY-MM-DD  (start = понеділок тижня)

router.get('/week', async (req, res) => {
    try {
        const start = new Date(req.query.start);        // понеділок
        if (isNaN(start.getTime())) return res.status(400).json({ message: 'Bad start date' });

        const days = [...Array(7)].map((_,i) => new Date(start.getTime() + i*86400000));
        const mapDate = (d) => d.toISOString().slice(0,10);
        const dayNum = (d) => { const x=d.getDay(); return x===0?7:x; };

        // 1) тягнемо ВЕСЬ розклад на тиждень (без фільтра is_active)
        const qLessons = `?select=id,student_id,day,lesson_start,lesson_end,is_active,student(name,surname,color,price,link)`;
        const { data: lessons } = await supabase.get('lesson', qLessons);

        // 2) тягнемо існуючі факти за тиждень
        const from = mapDate(days[0]), to = mapDate(days[6]);
        const qLogs = `?class_date=gte.${from}&class_date=lte.${to}`;
        const { data: logs } = await supabase.get('lesson_log', qLogs);

        // 3) будуємо список слотів (кожен урок → 0..1 слот цього тижня)
        const slots = [];
        for (const L of lessons) {
            const dateObj = days.find(d => dayNum(d) === L.day);
            if (!dateObj) continue;
            const date = mapDate(dateObj);
            const existing = logs.find(x =>
                x.lesson_id === L.id &&
                x.class_date === date &&
                x.start_time === L.lesson_start
            );
            slots.push({
                // для відмальовки
                date,
                hour: L.lesson_start.slice(0,2)+':00',
                start: L.lesson_start,
                end: L.lesson_end,
                is_active: L.is_active,
                color: L.student?.color ?? null,
                name: L.student?.name ?? '',
                surname: L.student?.surname ?? '',
                link: L.student?.link ?? null,
                price_default: L.student?.price ?? null,
                // для збереження
                lesson_id: L.id,
                student_id: L.student_id,
                // якщо вже є факт — підставляємо
                logged: !!existing,
                log: existing || null
            });
        }

        res.json(slots.sort((a,b)=> (a.date+a.start).localeCompare(b.date+b.start)));
    } catch (err) {
        const status = err.response?.status || 500;
        res.status(status).json(err.response?.data || { message: err.message });
    }
});

// POST /api/review/confirm-week
// body: [{lesson_id, student_id, class_date, start_time, end_time, price, status, is_paid}]
router.post('/confirm-week', async (req, res) => {
    try {
        const rows = (req.body || []).map(r => {
            const copy = { ...r };
            delete copy.id; delete copy.created_at;  // сервісні поля не шлемо
            return copy;
        });
        if (!rows.length) return res.status(400).json({ message: 'Empty payload' });

        const { data } = await supabase.upsert('lesson_log', rows, 'lesson_id,class_date,start_time');
        res.json(data);
    } catch (err) {
        const status = err.response?.status || 500;
        const detail = err.response?.data || { message: err.message };
        console.error('POST /student failed:', status, detail);
        res.status(status).json(err.response?.data || { message: err.message });
    }
});

// GET /api/stats/summary?start=YYYY-MM-DD&end=YYYY-MM-DD
router.get('/stats/summary', async (req, res) => {
    try {
        const { start, end } = req.query;
        const q = `?class_date=gte.${start}&class_date=lte.${end}&status=eq.done&select=price,minutes,student_id,student(name,surname)`;
        const { data } = await supabase.get('lesson_log', q);

        const totalAmount = data.reduce((s,x)=>s+(x.price||0),0);
        const totalLessons = data.length;
        const totalMinutes = data.reduce((s,x)=>s+(x.minutes||0),0);

        const byStudent = {};
        for (const r of data) {
            const key = r.student_id;
            byStudent[key] ??= { student_id:key, name:r.student?.name, surname:r.student?.surname, lessons:0, amount:0, minutes:0 };
            byStudent[key].lessons++;
            byStudent[key].amount += (r.price||0);
            byStudent[key].minutes += (r.minutes||0);
        }

        res.json({ totalAmount, totalLessons, totalMinutes, byStudent:Object.values(byStudent) });
    } catch (err) {
        const status = err.response?.status || 500;
        res.status(status).json(err.response?.data || { message: err.message });
    }
});

module.exports = router;
