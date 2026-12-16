const express = require("express");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Connection = require("../models/Connection");

const router = express.Router();

// GET my profile
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// UPDATE my profile (bio, location, skills)
router.put("/me", authMiddleware, async (req, res) => {
  try {
    const { bio, location, skillsOffered, skillsWanted } = req.body;

    if (skillsOffered !== undefined && !Array.isArray(skillsOffered)) {
      return res.status(400).json({ message: "skillsOffered must be a list" });
    }
    if (skillsWanted !== undefined && !Array.isArray(skillsWanted)) {
      return res.status(400).json({ message: "skillsWanted must be a list" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { bio, location, skillsOffered, skillsWanted },
      { new: true, runValidators: true }
    ).select("-password");

    res.status(200).json(updatedUser);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Invalid profile data" });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});
// VIEW another person's public profile
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user" });
    }

    const user = await User.findById(req.params.id).select(
      "name location bio skillsOffered skillsWanted rating totalReviews createdAt"
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMe = String(user._id) === String(req.userId);

    const reviews = await Review.find({ reviewee: user._id })
      .populate("reviewer", "name")
      .sort({ createdAt: -1 })
      .limit(20);

    let connection = null;
    if (!isMe) {
      const existing = await Connection.findOne({
        $or: [
          { requester: req.userId, recipient: user._id },
          { requester: user._id, recipient: req.userId },
        ],
      });
      if (existing) {
        connection = {
          id: existing._id,
          status: existing.status,
          direction: String(existing.requester) === String(req.userId) ? "sent" : "received",
        };
      }
    }

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        location: user.location,
        bio: user.bio,
        rating: user.rating,
        totalReviews: user.totalReviews,
        memberSince: user.createdAt,
      },
      skillsOffered: (user.skillsOffered || []).map((s) => ({ skillName: s.skillName, level: s.level })),
      skillsWanted: (user.skillsWanted || []).map((s) => ({ skillName: s.skillName, level: s.level })),
      reviews: reviews.map((r) => ({
        rating: r.rating,
        comment: r.comment,
        reviewerName: r.reviewer ? r.reviewer.name : "Former member",
        createdAt: r.createdAt,
      })),
      connection,
      isMe,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});
module.exports = router;