const mongoose = require("mongoose");
const SiteVisit = require("../modules/siteVisit");
const Project = require("../modules/project");

const { SITE_VISIT_TIME_SLOTS, SITE_VISIT_STATUSES } = SiteVisit;

function getIndiaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isValidDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isFutureOrToday(value) {
  return isValidDateString(value) && value >= getIndiaToday();
}

function sendError(res, status, message) {
  return res.status(status).json({ success: false, message });
}

// PUBLIC: Create a site visit request. The visit remains Pending until an admin confirms it.
const createSiteVisit = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      projectId,
      preferredDate,
      preferredTimeSlot,
      message = "",
    } = req.body || {};

    if (
      typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80
    ) {
      return sendError(res, 400, "Please enter your name (2–80 characters).");
    }

    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 120) {
      return sendError(res, 400, "Please enter a valid email address.");
    }

    const normalizedPhone = typeof phone === "string" ? phone.trim() : "";
    const phoneDigits = normalizedPhone.replace(/\D/g, "");
    if (phoneDigits.length < 7 || normalizedPhone.length > 20) {
      return sendError(res, 400, "Please enter a valid phone number.");
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return sendError(res, 400, "Please select a valid property.");
    }

    if (!isFutureOrToday(preferredDate)) {
      return sendError(res, 400, "Choose today or a future date for your site visit.");
    }

    if (!SITE_VISIT_TIME_SLOTS.includes(preferredTimeSlot)) {
      return sendError(res, 400, "Please select one of the available preferred time slots.");
    }

    if (typeof message !== "string" || message.trim().length > 1000) {
      return sendError(res, 400, "The message must be 1,000 characters or fewer.");
    }

    const project = await Project.findById(projectId).select("title");
    if (!project) {
      return sendError(res, 404, "The selected property could not be found.");
    }

    const siteVisit = await SiteVisit.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      projectId: project._id,
      projectTitle: project.title,
      preferredDate,
      preferredTimeSlot,
      message: message.trim(),
      status: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Your site visit request has been received. Our team will contact you to confirm the appointment.",
      siteVisit,
    });
  } catch (error) {
    console.error("Create Site Visit Error:", error.message);
    return sendError(res, 500, "Unable to submit the site visit request. Please try again.");
  }
};

// ADMIN: List all site visit requests.
const getSiteVisits = async (req, res) => {
  try {
    const siteVisits = await SiteVisit.find({})
      .sort({ preferredDate: 1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: siteVisits.length,
      siteVisits,
    });
  } catch (error) {
    console.error("Get Site Visits Error:", error.message);
    return sendError(res, 500, "Unable to load site visit requests.");
  }
};

// ADMIN: Update appointment status, confirmed slot and internal notes.
const updateSiteVisit = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, 400, "Invalid site visit ID.");
    }

    const siteVisit = await SiteVisit.findById(req.params.id);
    if (!siteVisit) {
      return sendError(res, 404, "Site visit request not found.");
    }

    const body = req.body || {};
    const allowedKeys = ["status", "scheduledDate", "scheduledTimeSlot", "adminNotes"];
    const unknownKeys = Object.keys(body).filter((key) => !allowedKeys.includes(key));
    if (unknownKeys.length) {
      return sendError(res, 400, "The update contains unsupported fields.");
    }

    if (Object.prototype.hasOwnProperty.call(body, "status")) {
      if (!SITE_VISIT_STATUSES.includes(body.status)) {
        return sendError(res, 400, "Invalid site visit status.");
      }
      siteVisit.status = body.status;
    }

    if (Object.prototype.hasOwnProperty.call(body, "scheduledDate")) {
      if (body.scheduledDate !== "" && !isValidDateString(body.scheduledDate)) {
        return sendError(res, 400, "Scheduled date must use YYYY-MM-DD format.");
      }
      siteVisit.scheduledDate = body.scheduledDate;
    }

    if (Object.prototype.hasOwnProperty.call(body, "scheduledTimeSlot")) {
      if (body.scheduledTimeSlot !== "" && !SITE_VISIT_TIME_SLOTS.includes(body.scheduledTimeSlot)) {
        return sendError(res, 400, "Choose a valid scheduled time slot.");
      }
      siteVisit.scheduledTimeSlot = body.scheduledTimeSlot;
    }

    if (Object.prototype.hasOwnProperty.call(body, "adminNotes")) {
      if (typeof body.adminNotes !== "string" || body.adminNotes.length > 1500) {
        return sendError(res, 400, "Admin notes must be 1,500 characters or fewer.");
      }
      siteVisit.adminNotes = body.adminNotes.trim();
    }

    if (siteVisit.status === "Confirmed") {
      if (!siteVisit.scheduledDate) siteVisit.scheduledDate = siteVisit.preferredDate;
      if (!siteVisit.scheduledTimeSlot) siteVisit.scheduledTimeSlot = siteVisit.preferredTimeSlot;
    }

    if (siteVisit.status === "Rescheduled") {
      if (!siteVisit.scheduledDate || !siteVisit.scheduledTimeSlot) {
        return sendError(res, 400, "Choose a confirmed date and time before marking this request as Rescheduled.");
      }
    }

    if (["Confirmed", "Rescheduled"].includes(siteVisit.status)) {
      if (!isFutureOrToday(siteVisit.scheduledDate)) {
        return sendError(res, 400, "The confirmed appointment date must be today or in the future.");
      }
      if (!SITE_VISIT_TIME_SLOTS.includes(siteVisit.scheduledTimeSlot)) {
        return sendError(res, 400, "Choose a valid confirmed time slot.");
      }
    }

    await siteVisit.save();

    return res.status(200).json({
      success: true,
      message: "Site visit updated successfully.",
      siteVisit,
    });
  } catch (error) {
    console.error("Update Site Visit Error:", error.message);
    return sendError(res, 400, error.message || "Unable to update the site visit.");
  }
};

module.exports = {
  createSiteVisit,
  getSiteVisits,
  updateSiteVisit,
};
