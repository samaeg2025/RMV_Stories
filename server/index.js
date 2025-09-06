// rmv-stories/server/index.js
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

// ---- Config ----
const PORT = process.env.PORT || 4000;

// Ensure upload dir exists: <project>/public/uploads
const uploadDir = path.join(process.cwd(), "public", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Multer storage: keep extension; slug filename; add timestamp
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const base = path
      .basename(file.originalname || "upload", ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const stamp = Date.now();
    cb(null, `${base}-${stamp}${ext || ".png"}`);
  },
});
const upload = multer({ storage });

// ---- App ----
const app = express();
app.use(cors()); // dev: allow all; in prod, lock this down
app.use(express.json({ limit: "2mb" }));

// Serve the files back under /uploads/...
app.use("/uploads", express.static(uploadDir));

// Health
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Single image: form field name "image"
app.post("/api/upload/image", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const publicUrl = `/uploads/${req.file.filename}`; // Vite can fetch this
  res.json({
    ok: true,
    url: publicUrl,
    filename: req.file.filename,
    size: req.file.size,
    mimetype: req.file.mimetype,
  });
});

// Multiple images: form field name "images"
app.post("/api/upload/images", upload.array("images", 24), (req, res) => {
  if (!Array.isArray(req.files) || req.files.length === 0)
    return res.status(400).json({ error: "No files uploaded" });
  const items = req.files.map((f) => ({
    url: `/uploads/${f.filename}`,
    filename: f.filename,
    size: f.size,
    mimetype: f.mimetype,
  }));
  res.json({ ok: true, items });
});

// Start
app.listen(PORT, () => {
  console.log(`Upload server listening on http://localhost:${PORT}`);
  console.log(`Serving files from ${uploadDir}`);
});
