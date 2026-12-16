const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  location: { type: String, required: true },
  bio: { type: String, default: "" },
  profilePic: { type: String, default: "" },
  skillsOffered: [
    {
      skillName: { type: String, required: true },
      level: { type: String, enum: ["Beginner", "Intermediate", "Expert"], default: "Beginner" }
    }
  ],
  skillsWanted: [
    {
      skillName: { type: String, required: true },
      level: { type: String, enum: ["Beginner", "Intermediate", "Expert"], default: "Beginner" }
    }
  ],
  rating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);