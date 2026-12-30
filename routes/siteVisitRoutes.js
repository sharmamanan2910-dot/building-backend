const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authmiddleware");
const {
  createSiteVisit,
  getSiteVisits,
  updateSiteVisit,
} = require("../controllers/siteVisitController");

// PUBLIC: Submit a property site visit request.
router.post("/", createSiteVisit);

// ADMIN: View all site visit requests.
router.get("/", protect, getSiteVisits);

// ADMIN: Confirm, reschedule, complete or cancel a visit.
router.patch("/:id", protect, updateSiteVisit);

module.exports = router;
