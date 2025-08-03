// server.js
// Простой web-сервис на Node.js и Express для сопоставления списков по суммам

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import bodyParser from "body-parser";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 5000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// Функция парсинга сумм: удаляет все запятые до последней и оставляет её как десятичный разделитель
function parseSum(str) {
  // Убираем пробелы
  const noSpaces = str.replace(/\s/g, "");
  // Удаляем запятые до последней
  const cleanedThousands = noSpaces.replace(/,(?=.*?,)/g, "");
  // Заменяем единственную оставшуюся запятую на точку
  const normalized = cleanedThousands.replace(",", ".");
  return parseFloat(normalized);
}

// POST /match
// body: { firstList: [{ name, sumStr }], secondList: [ sumStr ] }
app.post("/match", (req, res) => {
  const { firstList, secondList } = req.body;
  const first = firstList.map((item) => ({
    name: item.name,
    sum: parseSum(item.sumStr),
  }));
  const second = secondList.map(parseSum);

  // Генерируем все пары
  const pairs = [];
  first.forEach((item, i) => {
    second.forEach((target, j) => {
      pairs.push({ i, j, diff: Math.abs(item.sum - target) });
    });
  });
  pairs.sort((a, b) => a.diff - b.diff);

  // Жадное сопоставление
  const usedI = new Set();
  const usedJ = new Set();
  const assignments = [];
  for (const { i, j } of pairs) {
    if (!usedI.has(i) && !usedJ.has(j)) {
      usedI.add(i);
      usedJ.add(j);
      assignments.push({ i, j });
    }
    if (assignments.length >= Math.min(first.length, second.length)) break;
  }

  // Формируем результат и сортируем по порядку второго списка
  const result = assignments
    .map(({ i, j }) => ({
      name: first[i].name,
      originalSum: first[i].sum,
      matchedTo: second[j],
    }))
    .sort((a, b) => second.indexOf(a.matchedTo) - second.indexOf(b.matchedTo));

  res.json(result);
});

// Запуск сервера
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
