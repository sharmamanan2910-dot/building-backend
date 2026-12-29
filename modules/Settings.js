
const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "company",
      unique: true,
      immutable: true,
    },

    companyName: {
      type: String,
      required: true,
      trim: true,
      default: "Sharma Developers",
    },

    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      validate: {
        validator: (value) =>
          !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: "Please enter a valid email address.",
      },
    },

    contactPhone: {
      type: String,
      trim: true,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    website: {
      type: String,
      trim: true,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },

    // Active public website design
    activeDesign: {
      type: String,
      enum: ["design1", "design2", "design3"],
      default: "design1",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);
