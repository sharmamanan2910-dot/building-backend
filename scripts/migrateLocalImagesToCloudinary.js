
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const connectDB = require("../config/db");
const cloudinary = require("../config/cloudinary");
const Project = require("../modules/project");

const uploadsDirectory = path.join(__dirname, "../uploads");

const allowedExtensions = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
];

// Get the old local filename from a project's image URL
function getLocalFilename(imageUrl) {
  if (typeof imageUrl !== "string") {
    return null;
  }

  const marker = "/uploads/";
  const markerIndex = imageUrl.indexOf(marker);

  if (markerIndex !== -1) {
    const rawFilename = imageUrl
      .slice(markerIndex + marker.length)
      .split(/[?#]/)[0];

    try {
      return path.basename(decodeURIComponent(rawFilename));
    } catch {
      return null;
    }
  }

  return null;
}

// Create a predictable Cloudinary public ID
function createPublicId(filename) {
  const parsed = path.parse(filename);

  const safeName = parsed.name.replace(/[^a-zA-Z0-9_-]/g, "_");
  const extension = parsed.ext.replace(".", "").toLowerCase();

  return `sharma-developers/properties/legacy_${safeName}_${extension}`;
}

// Upload a local image or reuse its existing Cloudinary asset
async function uploadOrReuseImage(filename) {
  const localPath = path.join(uploadsDirectory, filename);
  const publicId = createPublicId(filename);

  // Check whether this migration already uploaded the image
  try {
    const existingAsset = await cloudinary.api.resource(publicId, {
      resource_type: "image",
      type: "upload",
    });

    console.log(`Already in Cloudinary: ${filename}`);

    return {
      filename,
      url: existingAsset.secure_url,
      reused: true,
    };
  } catch (error) {
    const statusCode =
      error.http_code ||
      error.error?.http_code ||
      error.statusCode;

    if (statusCode !== 404) {
      throw error;
    }
  }

  // Upload the original local image
  const uploadedAsset = await cloudinary.uploader.upload(localPath, {
    public_id: publicId,
    resource_type: "image",
    overwrite: false,
  });

  console.log(`Uploaded: ${filename}`);

  return {
    filename,
    url: uploadedAsset.secure_url,
    reused: false,
  };
}

async function migrateImages() {
  await connectDB();

  try {
    // Check local uploads folder
    await fs.promises.mkdir(uploadsDirectory, {
      recursive: true,
    });

    const allFiles = await fs.promises.readdir(uploadsDirectory);

    const imageFiles = allFiles.filter((filename) =>
      allowedExtensions.includes(
        path.extname(filename).toLowerCase()
      )
    );

    if (imageFiles.length === 0) {
      console.log("No local images found in backend/uploads.");
      return;
    }

    console.log(`Found ${imageFiles.length} local images.`);

    // Upload all local images before changing MongoDB
    const imageUrlMap = new Map();

    let uploadedCount = 0;
    let reusedCount = 0;

    for (const filename of imageFiles) {
      const result = await uploadOrReuseImage(filename);

      imageUrlMap.set(filename, result.url);

      if (result.reused) {
        reusedCount++;
      } else {
        uploadedCount++;
      }
    }

    console.log("\nCloudinary upload phase completed.");

    // Update project records in MongoDB
    const projects = await Project.find({});

    let updatedProjects = 0;
    let updatedReferences = 0;

    const missingFiles = new Set();

    for (const project of projects) {
      const oldImages = project.images || [];

      let projectChanged = false;

      const newImages = oldImages.map((imageUrl) => {
        const filename = getLocalFilename(imageUrl);

        if (!filename) {
          // Preserve already migrated or external URLs
          return imageUrl;
        }

        const cloudinaryUrl = imageUrlMap.get(filename);

        if (!cloudinaryUrl) {
          missingFiles.add(filename);
          return imageUrl;
        }

        if (imageUrl !== cloudinaryUrl) {
          projectChanged = true;
          updatedReferences++;

          return cloudinaryUrl;
        }

        return imageUrl;
      });

      if (projectChanged) {
        project.images = newImages;
        await project.save();

        updatedProjects++;

        console.log(`Updated project: ${project.title}`);
      }
    }

    // Final report
    console.log("\n========== MIGRATION REPORT ==========");
    console.log(`Local images found: ${imageFiles.length}`);
    console.log(`New Cloudinary uploads: ${uploadedCount}`);
    console.log(`Existing Cloudinary assets reused: ${reusedCount}`);
    console.log(`Projects updated in MongoDB: ${updatedProjects}`);
    console.log(`Image URLs migrated: ${updatedReferences}`);
    console.log(`Missing local files: ${missingFiles.size}`);

    if (missingFiles.size > 0) {
      console.log("\nImages referenced in MongoDB but not found locally:");

      for (const filename of missingFiles) {
        console.log(`- ${filename}`);
      }
    }

    console.log("\nMigration completed.");
    console.log("Original local images have NOT been deleted.");
    console.log("=====================================");
  } finally {
    await mongoose.disconnect();
  }
}

migrateImages().catch(async (error) => {
  console.error("\nMigration failed:", error.message);

  await mongoose.disconnect().catch(() => { });

  process.exitCode = 1;
});
