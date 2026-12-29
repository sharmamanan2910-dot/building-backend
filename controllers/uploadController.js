const cloudinary = require("../config/cloudinary");
const Project = require("../modules/project");

// Upload one image buffer to Cloudinary.
const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "sharma-developers/properties",
        resource_type: "image",
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    uploadStream.end(file.buffer);
  });
};

// ADMIN: Upload project images.
const uploadProjectImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: "Please select at least one image.",
      });
    }

    const uploadedAssets = await Promise.all(
      req.files.map((file) => uploadToCloudinary(file))
    );

    const imageUrls = uploadedAssets.map((asset) => asset.secure_url);

    const imageDetails = uploadedAssets.map((asset) => ({
      publicId: asset.public_id,
      url: asset.secure_url,
      format: asset.format,
      bytes: asset.bytes,
    }));

    return res.status(201).json({
      message: "Images uploaded to Cloudinary successfully.",
      images: imageUrls,
      imageDetails,
    });
  } catch (error) {
    console.error("Cloudinary Upload Error:", error.message);

    return res.status(500).json({
      message: "Cloudinary image upload failed.",
      error: error.message,
    });
  }
};

// ADMIN: Upload one PDF brochure or floor plan to Cloudinary.
const uploadPropertyDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a PDF document to upload.",
      });
    }

    // Verify the actual PDF signature instead of trusting only the browser MIME type.
    const pdfHeader = req.file.buffer.subarray(0, 1024);
    const hasPdfSignature = pdfHeader.includes(Buffer.from("%PDF-"));
    if (!hasPdfSignature) {
      return res.status(400).json({
        message: "The selected file is not a valid PDF document.",
      });
    }

    const uploadedAsset = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "sharma-developers/documents",
          resource_type: "image",
          use_filename: true,
          unique_filename: true,
          overwrite: false,
        },
        (error, result) => {
          if (error) {
            return reject(error);
          }
          resolve(result);
        }
      );

      uploadStream.end(req.file.buffer);
    });

    if (!uploadedAsset?.secure_url) {
      throw new Error("Cloudinary did not return a secure document URL.");
    }

    return res.status(201).json({
      message: "PDF document uploaded successfully.",
      document: {
        publicId: uploadedAsset.public_id,
        url: uploadedAsset.secure_url,
        secureUrl: uploadedAsset.secure_url,
        format: uploadedAsset.format || "pdf",
        bytes: uploadedAsset.bytes || req.file.size,
        originalFilename: req.file.originalname,
        resourceType: uploadedAsset.resource_type || "image",
      },
    });
  } catch (error) {
    console.error("Cloudinary PDF Upload Error:", error.message);

    return res.status(500).json({
      message: "PDF upload to Cloudinary failed.",
      error: error.message,
    });
  }
};

// ADMIN: Get uploaded Cloudinary images.
const getUploadedImages = async (req, res) => {
  try {
    const result = await cloudinary.api.resources({
      type: "upload",
      resource_type: "image",
      prefix: "sharma-developers/properties",
      max_results: 100,
    });

    const images = result.resources.map((asset) => ({
      fileName: asset.public_id,
      publicId: asset.public_id,
      url: asset.secure_url,
      size: asset.bytes,
      uploadedAt: asset.created_at,
      format: asset.format,
    }));

    return res.status(200).json({
      count: images.length,
      images,
      nextCursor: result.next_cursor || null,
    });
  } catch (error) {
    console.error("Get Cloudinary Images Error:", error.message);

    return res.status(500).json({
      message: "Unable to retrieve Cloudinary images.",
    });
  }
};

// ADMIN: Delete an unused Cloudinary image.
const deleteUploadedImage = async (req, res) => {
  try {
    const { publicId } = req.body;

    if (
      typeof publicId !== "string" ||
      !publicId.startsWith("sharma-developers/properties/") ||
      publicId.length > 255
    ) {
      return res.status(400).json({
        message: "Invalid Cloudinary image ID.",
      });
    }

    // Check if any project is using this image.
    const projects = await Project.find({}, { images: 1 }).lean();

    const isUsed = projects.some((project) =>
      (project.images || []).some(
        (imageUrl) =>
          typeof imageUrl === "string" && imageUrl.includes(`/${publicId}.`)
      )
    );

    if (isUsed) {
      return res.status(409).json({
        message:
          "This image is being used by a property. Remove it from that project first.",
      });
    }

    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      type: "upload",
      invalidate: true,
    });

    if (result.result !== "ok") {
      return res.status(404).json({
        message: "Image not found in Cloudinary.",
      });
    }

    return res.status(200).json({
      message: "Cloudinary image deleted successfully.",
    });
  } catch (error) {
    console.error("Cloudinary Delete Error:", error.message);

    return res.status(500).json({
      message: "Unable to delete Cloudinary image.",
    });
  }
};

module.exports = {
  uploadProjectImages,
  uploadPropertyDocument,
  getUploadedImages,
  deleteUploadedImage,
};
