const mongoose = require("mongoose");

const SITE_VISIT_TIME_SLOTS = [
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
];

const SITE_VISIT_STATUSES = [
  "Pending",
  "Confirmed",
  "Rescheduled",
  "Completed",
  "Cancelled",
];

const siteVisitSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    projectTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    preferredDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    preferredTimeSlot: {
      type: String,
      required: true,
      enum: SITE_VISIT_TIME_SLOTS,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    status: {
      type: String,
      enum: SITE_VISIT_STATUSES,
      default: "Pending",
      index: true,
    },
    scheduledDate: {
      type: String,
      default: "",
      match: [/^$|^\d{4}-\d{2}-\d{2}$/, "Scheduled date must use YYYY-MM-DD format."],
    },
    scheduledTimeSlot: {
      type: String,
      enum: ["", ...SITE_VISIT_TIME_SLOTS],
      default: "",
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
  },
  { timestamps: true }
);

siteVisitSchema.index({ preferredDate: 1, preferredTimeSlot: 1, status: 1 });

module.exports = mongoose.model("SiteVisit", siteVisitSchema);
module.exports.SITE_VISIT_TIME_SLOTS = SITE_VISIT_TIME_SLOTS;
module.exports.SITE_VISIT_STATUSES = SITE_VISIT_STATUSES;
