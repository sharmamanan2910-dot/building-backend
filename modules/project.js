const mongoose = require("mongoose");

const floorPlanSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: "",
    },
    // Optional image preview for the floor plan (for example, a Cloudinary URL).
    image: {
      type: String,
      trim: true,
      default: "",
    },
    // Optional direct link to the floor-plan file or image.
    url: {
      type: String,
      trim: true,
      default: "",
    },
    fileUrl: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Project title is required."],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, "Project description is required."],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Project location is required."],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Project price is required."],
      min: 0,
    },
    propertyType: {
      type: String,
      enum: ["Residential", "Commercial", "Luxury"],
      default: "Residential",
    },
    status: {
      type: String,
      enum: ["Upcoming", "Ongoing", "Completed"],
      default: "Upcoming",
    },
    images: {
      type: [String],
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
    },

    // Property specifications shown on the public property details page.
    builtUpArea: {
      type: String,
      trim: true,
      default: "",
    },
    area: {
      type: String,
      trim: true,
      default: "",
    },
    superBuiltUpArea: {
      type: String,
      trim: true,
      default: "",
    },
    bedrooms: {
      type: Number,
      min: 0,
      default: null,
    },
    bathrooms: {
      type: Number,
      min: 0,
      default: null,
    },
    floors: {
      type: String,
      trim: true,
      default: "",
    },
    possessionDate: {
      type: String,
      trim: true,
      default: "",
    },
    reraNumber: {
      type: String,
      trim: true,
      default: "",
    },

    // Additional property information.
    amenities: {
      type: [String],
      default: [],
    },
    floorPlans: {
      type: [floorPlanSchema],
      default: [],
    },
    brochureUrl: {
      type: String,
      trim: true,
      default: "",
    },

    // Google Maps links. If mapEmbedUrl is empty, the frontend can create
    // a location search embed from the project's location text.
    googleMapsUrl: {
      type: String,
      trim: true,
      default: "",
    },
    mapUrl: {
      type: String,
      trim: true,
      default: "",
    },
    mapEmbedUrl: {
      type: String,
      trim: true,
      default: "",
    },
    contactPhone: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

function makeSlug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Generate a slug for new projects or when the title changes, unless a slug
// was explicitly supplied by the controller/admin form.
projectSchema.pre("validate", function () {
  if (!this.slug || this.isModified("title")) {
    this.slug = makeSlug(this.title);
  }
});

module.exports = mongoose.model("Project", projectSchema);
