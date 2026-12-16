const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Todo = require('./models/Todo');

const app = express();

app.use(cors());
app.use(express.json());

// MongoDB ulanishini keshlash (Vercel Serverless uchun)
let isConnected = false;

async function connectDB() {
  if (isConnected) return;
  try {
    const db = await mongoose.connect(process.env.MONGO_URI);
    isConnected = db.connections[0].readyState === 1;
    console.log('MongoDB ulandi');
  } catch (err) {
    console.error('MongoDB xatosi:', err);
    throw err;
  }
}

// Har bir so'rovdan oldin baza ulanganini tekshirish
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ error: 'Bazaga ulanishda xatolik' });
  }
});

// Tekshirish uchun asosiy yo'l
app.get('/', (req, res) => {
  res.json({ message: 'MERN Todo API ishlamoqda' });
});

// Barcha vazifalarni olish
app.get('/api/todos', async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: -1 });
    res.json(todos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Yangi vazifa qo'shish
app.post('/api/todos', async (req, res) => {
  try {
    if (!req.body.text) {
      return res.status(400).json({ error: 'Vazifa matni kiritilishi shart' });
    }
    const todo = await Todo.create({ text: req.body.text });
    res.status(201).json(todo);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vazifa holatini o'zgartirish (bajarildi / bajarilmadi)
app.put('/api/todos/:id', async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Topilmadi' });

    todo.completed = !todo.completed;
    await todo.save();
    res.json(todo);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vazifani o'chirish
app.delete('/api/todos/:id', async (req, res) => {
  try {
    await Todo.findByIdAndDelete(req.params.id);
    res.json({ message: "O'chirildi" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Lokal kompyuterda ishga tushirish uchun
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server ${PORT}-portda ishlamoqda`));
}

// Vercel uchun eksport qilish
module.exports = app;