
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const inquiryRoutes = require("./routes/inquiryRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const settingsRoutes = require("./routes/settingsRoutes");

const app = express();

// ================================
// MIDDLEWARE
// ================================

app.use(cors());
app.use(express.json());

// Serve uploaded images from the uploads folder
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// ================================
// HOME API
// ================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Sharma Developers Backend API",
  });
});

// ================================
// API ROUTES
// ================================

app.use("/api/projects", projectRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/inquiries", inquiryRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/site-visits", require("./routes/siteVisitRoutes"));
// ================================
// START SERVER
// ================================

const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(
        `Sharma Developers Server running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
