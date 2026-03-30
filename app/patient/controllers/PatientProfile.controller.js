//PatientProfile.controller.js
const PatientProfileService = require("../services/PatientProfile.service");

// ===============================
// GET PROFILE
// ===============================
exports.getProfile = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ detail: "Unauthorized" });
    }

    const profile = await PatientProfileService.getProfile(user.phone);

    return res.status(200).json(profile);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ detail: "Failed to get profile" });
  }
};

// ===============================
// UPDATE / CREATE PROFILE
// ===============================
exports.updateProfile = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ detail: "Unauthorized" });
    }

    const {
      name,
      gender,
      dob,
      email,
      city,
      marital_status,
      blood_group,
      profile_image,
    } = req.body;

    const result = await PatientProfileService.updateProfile(
      user.phone,
      {
        name,
        gender,
        dob,
        email,
        city,
        marital_status,
        blood_group,
        profile_image,
      }
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);

    // Custom error handling (same as Django responses)
    if (error.message === "VALIDATION_ERROR") {
      return res.status(400).json({
        detail: "Missing required fields",
      });
    }

    if (error.message === "IMAGE_SAVE_FAILED") {
      return res.status(500).json({
        detail: "Failed to save profile image",
      });
    }

    return res.status(500).json({
      detail: "Internal server error",
    });
  }
};