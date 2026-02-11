// app.js
// Dashboard statistik harian و شهري + صفحة خاصة بالـ code

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ===== MongoDB =====
mongoose.connect('mongodb+srv://apslun:abdoolfree1@cluster0.vo1kj74.mongodb.net/the');

const g = new mongoose.Schema({
  cabang: String,
  date: String, // YYYY/MM/DD
  orders: Number,
  source: Object,
  code: String,
});

const Report = mongoose.model(
  'Report',        // اسم الـ Model (أي اسم تحبه)
  g,    // شكل البيانات
  'incomes'            // 👈 اسم collection الحقيقي في MongoDB
);

// ===== Routes =====
app.get('/test', async (req, res) => {
  const data = await Report.find();
  res.json(data);
});

// Dashboard (daily / monthly)
// routes
app.get('/dashboard', async (req, res) => {
  const { date, month, cabang } = req.query;

  const filter = {};
  if (cabang) filter.cabang = cabang;

  // يومي
  if (date) {
    filter.date = date; // YYYY/MM/DD
  }

  // شهري
  if (month) {
    filter.date = new RegExp(`^${month}`); // YYYY/MM
  }

  const data = await Report.find(filter).lean();

  res.render('dashboard', {
    data,
    filters: { date, month, cabang }
  });
});
app.get('/duplicates', async (req, res) => {
  const duplicates = await Report.aggregate([
    {
      $group: {
        _id: "$code",
        count: { $sum: 1 },
        docs: { $push: "$$ROOT" }
      }
    },
    { $match: { count: { $gt: 1 } } }
  ]);

  const totalDocs = await Report.countDocuments();

  let totalDuplicates = 0;
  duplicates.forEach(d => {
    totalDuplicates += (d.count - 1);
  });

  const totalNonDuplicates = totalDocs - totalDuplicates;

  res.render('duplicates', {
    duplicates,
    totalDuplicates,
    totalNonDuplicates,
    totalDocs
  });
});
app.post('/duplicates/delete/:id', async (req, res) => {
  await Report.findByIdAndDelete(req.params.id);
  res.redirect('/duplicates');
});






// صفحة خاصة بالـ code

app.listen(3000, () => console.log('Server running on http://localhost:3000'));