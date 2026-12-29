
const mongoose = require("mongoose");
const Inquiry = require("../modules/Inquiry");

// PUBLIC: Create a new enquiry
const createInquiry = async (req, res) => {
  try {
    const { name, email, phone, message, projectId, projectTitle } =
      req.body;

    if (!name || !email || !phone || !message) {
      return res.status(400).json({
        message: "Please fill in all required fields.",
      });
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    if (!/^\+?\d{7,15}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Please enter a valid phone number.",
      });
    }

    const inquiry = await Inquiry.create({
      name,
      email,
      phone: cleanPhone,
      message,
      projectId,
      projectTitle,
    });

    return res.status(201).json({
      message: "Your enquiry has been submitted successfully.",
      inquiry,
    });
  } catch (error) {
    console.error("Create Inquiry Error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Server error. Could not submit enquiry.",
    });
  }
};

// ADMIN: Get all enquiries
const getAllInquiries = async (req, res) => {
  try {
    const inquiries = await Inquiry.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      count: inquiries.length,
      inquiries,
    });
  } catch (error) {
    console.error("Get Inquiries Error:", error.message);

    return res.status(500).json({
      message: "Could not retrieve enquiries.",
    });
  }
};

// ADMIN: Update enquiry status
const updateInquiryStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["New", "Contacted", "Closed"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid status. Use New, Contacted, or Closed.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid enquiry ID.",
      });
    }

    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!inquiry) {
      return res.status(404).json({
        message: "Enquiry not found.",
      });
    }

    return res.status(200).json({
      message: "Enquiry status updated successfully.",
      inquiry,
    });
  } catch (error) {
    console.error("Update Inquiry Error:", error.message);

    return res.status(500).json({
      message: "Could not update enquiry status.",
    });
  }
};

module.exports = {
  createInquiry,
  getAllInquiries,
  updateInquiryStatus,
};
