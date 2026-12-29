const multer = require("multer");
const path = require("path");

const storage = multer.memoryStorage();

// Existing property image upload validation. Keep these limits unchanged.
const imageFileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    return cb(null, true);
  }

  return cb(
    new Error("Only JPG, PNG and WEBP images are allowed.")
  );
};

const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
  },
});

// Separate PDF middleware for brochures and floor plans.
// This does not change the existing image upload middleware above.
const documentFileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname || "").toLowerCase();
  const isPdfMimeType = file.mimetype === "application/pdf";
  const isPdfExtension = extension === ".pdf";

  if (isPdfMimeType && isPdfExtension) {
    return cb(null, true);
  }

  return cb(new Error("Only PDF documents are allowed."));
};

upload.document = multer({
  storage,
  fileFilter: documentFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
}).single("document");

module.exports = upload;
