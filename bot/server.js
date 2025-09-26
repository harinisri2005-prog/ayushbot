// server.js
const express = require("express");
const path = require("path");
const multer = require("multer");
const FormData = require("form-data");
const axios = require("axios"); // Use axios instead of fetch

const app = express();
const upload = multer();

const PLANTNET_API_KEY = "2b105AqRU7zSXNlDin3ULpKuq"; // Replace with your PlantNet API key

// Serve static frontend files
app.use(express.static(path.join(__dirname, "public")));

// GET / → serve index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// POST /identify → handle image upload and PlantNet API call
app.post("/identify", upload.single("images"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No image uploaded" });
    }

    // Prepare multipart/form-data
    const formData = new FormData();
    formData.append("images", req.file.buffer, req.file.originalname);
    formData.append("organs", "auto"); // auto-detect leaf/flower/fruit

    // Send request to PlantNet API using axios
    const response = await axios.post(
      `https://my-api.plantnet.org/v2/identify/all?api-key=${PLANTNET_API_KEY}`,
      formData,
      { headers: formData.getHeaders(), timeout: 30000 }
    );

    const data = response.data;

    if (!data.results || data.results.length === 0) {
      return res.json({ success: false, message: "Sorry, I couldn’t identify the plant 🌿" });
    }

    // Format top 3 plant suggestions
    const topPlants = data.results
      .slice(0, 3)
      .map((plant, idx) => {
        const sciName = plant?.species?.scientificNameWithoutAuthor || plant?.species?.scientificName || "Unknown";
        const commonName = plant?.species?.commonNames?.[0] || "Unknown";
        const confidence = plant?.score?.toFixed(2) || "0.00";
        return `${idx + 1}. ${sciName} (${commonName}) - Confidence: ${confidence}`;
      })
      .join("\n");

    const message = `🌱 Top Plant Suggestions:\n\n${topPlants}`;

    res.json({ success: true, message, results: data.results });
  } catch (err) {
    console.error("Plant identification error:", err.response?.data || err.message);
    res.status(500).json({ success: false, message: "Failed to identify plant", error: err.message });
  }
});

// Start server
const PORT = 3001;
app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
