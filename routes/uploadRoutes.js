const express = require("express");
const router = express.Router();

const upload = require("../middleware/uploadMiddleware");
const { protect } = require("../middleware/authMiddleware");

const {
  uploadProjectImages,
  uploadPropertyDocument,
  getUploadedImages,
  deleteUploadedImage,
} = require("../controllers/uploadController");

// ADMIN: View Cloudinary images.
router.get("/", protect, getUploadedImages);

// ADMIN: Upload images to Cloudinary. Existing image route is unchanged.
router.post(
  "/",
  protect,
  (req, res, next) => {
    upload.array("images", 10)(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      next();
    });
  },
  uploadProjectImages
);

// ADMIN: Upload one PDF brochure or floor plan to Cloudinary.
router.post(
  "/documents",
  protect,
  (req, res, next) => {
    upload.document(req, res, (error) => {
      if (error) {
        const message = error.code === "LIMIT_FILE_SIZE"
          ? "PDF must be 10 MB or smaller."
          : error.message || "PDF upload failed.";

        return res.status(400).json({ message });
      }

      next();
    });
  },
  uploadPropertyDocument
);

// ADMIN: Delete a Cloudinary image.
router.delete("/delete", protect, deleteUploadedImage);

module.exports = router;
