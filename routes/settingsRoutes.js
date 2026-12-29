
const express = require("express");
const router = express.Router();

const {
  getSettings,
  updateSettings,
} = require("../controllers/settingsController");

const { protect } = require("../middleware/authMiddleware");

// Public: Read company information
router.get("/", getSettings);

// Admin only: Update company information
router.put("/", protect, updateSettings);

module.exports = router;

