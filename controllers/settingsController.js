
const Settings = require("../modules/Settings");

// Get company settings
const getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne({ key: "company" });

    if (!settings) {
      settings = await Settings.create({
        key: "company",
        companyName: "Sharma Developers",
        activeDesign: "design1",
      });
    }

    return res.status(200).json({
      message: "Company settings retrieved successfully.",
      settings,
    });
  } catch (error) {
    console.error("Get Settings Error:", error.message);

    return res.status(500).json({
      message: "Unable to retrieve company settings.",
    });
  }
};

// Update company settings and active website design
const updateSettings = async (req, res) => {
  try {
    const allowedFields = [
      "companyName",
      "contactEmail",
      "contactPhone",
      "address",
      "website",
      "description",
      "activeDesign",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (
      updates.companyName !== undefined &&
      !String(updates.companyName).trim()
    ) {
      return res.status(400).json({
        message: "Company name cannot be empty.",
      });
    }

    const settings = await Settings.findOneAndUpdate(
      { key: "company" },
      {
        $set: updates,
        $setOnInsert: {
          key: "company",
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      message: "Company settings updated successfully.",
      settings,
    });
  } catch (error) {
    console.error("Update Settings Error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Unable to update company settings.",
    });
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
