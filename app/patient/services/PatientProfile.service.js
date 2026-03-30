//PatientProfile.service.jsconst fs = require("fs");
const path = require("path");
const { getPool } = require("../../database/init");

// ===============================
// GET PROFILE
// ===============================
exports.getProfile = async (phone) => {
  const pool = getPool();

  try {
    let result = await pool.query(
      "SELECT * FROM patients WHERE phone = $1",
      [phone]
    );

    // 🆕 Auto-create profile if not exist
    if (result.rows.length === 0) {
      const insert = await pool.query(
        "INSERT INTO patients (phone) VALUES ($1) RETURNING *",
        [phone]
      );
      return insert.rows[0];
    }

    return result.rows[0];
  } catch (err) {
    console.error("Get Profile Error:", err.message);
    throw err;
  }
};

// ===============================
// UPDATE / CREATE PROFILE
// ===============================
exports.updateProfile = async (phone, data) => {
  const pool = getPool();

  const {
    name,
    gender,
    dob,
    email,
    city,
    marital_status,
    blood_group,
    profile_image,
  } = data;

  try {
    // 🔍 Check if profile exists
    const existing = await pool.query(
      "SELECT * FROM patients WHERE phone = $1",
      [phone]
    );

    const isNewProfile = existing.rows.length === 0;

    // 🛑 Validation (same Django logic)
    if (isNewProfile && (!name || !gender || !dob || !email)) {
      throw new Error("VALIDATION_ERROR");
    }

    let imageUrl = existing.rows[0]?.profile_image || "";

    // ===============================
    // 📸 Handle Base64 Image
    // ===============================
    if (profile_image) {
      try {
        const base64Data = profile_image.replace(
          /^data:image\/\w+;base64,/,
          ""
        );

        const fileName = `${phone}_${Date.now()}.jpg`;
        const uploadDir = path.join(__dirname, "../../uploads/profile_images");

        fs.mkdirSync(uploadDir, { recursive: true });

        const filePath = path.join(uploadDir, fileName);

        fs.writeFileSync(filePath, base64Data, "base64");

        imageUrl = `http://localhost:3000/uploads/profile_images/${fileName}`;
      } catch (err) {
        console.error("Image Save Error:", err.message);
        throw new Error("IMAGE_SAVE_FAILED");
      }
    }

    let result;

    // ===============================
    // 🆕 INSERT
    // ===============================
    if (isNewProfile) {
      result = await pool.query(
        `INSERT INTO patients 
        (phone, name, gender, dob, email, city, marital_status, blood_group, profile_image)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        RETURNING *`,
        [phone, name, gender, dob, email, city, marital_status, blood_group, imageUrl]
      );
    }

    // ===============================
    // 🔄 UPDATE
    // ===============================
    else {
      const old = existing.rows[0];

      result = await pool.query(
        `UPDATE patients SET
          name=$1,
          gender=$2,
          dob=$3,
          email=$4,
          city=$5,
          marital_status=$6,
          blood_group=$7,
          profile_image=$8
         WHERE phone=$9
         RETURNING *`,
        [
          name ?? old.name,
          gender ?? old.gender,
          dob ?? old.dob,
          email ?? old.email,
          city ?? old.city,
          marital_status ?? old.marital_status,
          blood_group ?? old.blood_group,
          imageUrl,
          phone,
        ]
      );
    }

    return {
      message: "Profile saved successfully.",
      profile: result.rows[0],
    };

  } catch (err) {
    console.error("Update Profile Error:", err.message);
    throw err;
  }
};