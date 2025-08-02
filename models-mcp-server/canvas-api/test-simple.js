console.log("🧪 Тестовий сервер запускається...");
console.log("📂 Поточна директорія:", process.cwd());
console.log("📁 __dirname:", __dirname);
console.log("📄 __filename:", __filename);

const express = require("express");
const app = express();

app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Тестовий сервер працює" });
});

app.listen(3000, "0.0.0.0", () => {
  console.log("✅ Тестовий сервер запущено на порту 3000");
});
