
const express = require("express");
const router = express.Router();

const {
  createInquiry,
  getAllInquiries,
  updateInquiryStatus,
} = require("../controllers/inquiryController");

const { protect } = require("../middleware/authmiddleware");

// Public route: submit an enquiry
router.post("/", createInquiry);

// Protected routes: admin enquiry management
router.get("/", protect, getAllInquiries);
router.patch("/:id/status", protect, updateInquiryStatus);

module.exports = router;
