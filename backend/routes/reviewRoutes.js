const express = require("express");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Session = require("../models/Session");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Recalculate a user's average rating from all reviews they received
const refreshRating = async (userId) => {
  const stats = await Review.aggregate([
    { $match: { reviewee: userId } },
    { $group: { _id: "$reviewee", average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  const average = stats.length ? Math.round(stats[0].average * 10) / 10 : 0;
  const count = stats.length ? stats[0].count : 0;

  await User.findByIdAndUpdate(userId, { rating: average, totalReviews: count });
};

// SUBMIT a review: only the learner can review the teacher, after the session is completed
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { sessionId, rating, comment } = req.body;

    if (!sessionId || !mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({ message: "Invalid session" });
    }

    const score = Number(rating);
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    // proposer = the learner, invitee = the teacher
    const isLearner = String(session.proposer) === String(req.userId);
    const isTeacher = String(session.invitee) === String(req.userId);
    if (!isLearner && !isTeacher) {
      return res.status(403).json({ message: "This is not your session" });
    }
    if (!isLearner) {
      return res.status(403).json({ message: "Only the person who learned in this session can review it" });
    }

    if (session.status !== "completed") {
      return res.status(400).json({ message: "You can review a session only after it is completed" });
    }

    const existing = await Review.findOne({ session: session._id, reviewer: req.userId });
    if (existing) {
      return res.status(400).json({ message: "You have already reviewed this session" });
    }

    const reviewee = session.invitee;

    try {
      await Review.create({
        session: session._id,
        reviewer: req.userId,
        reviewee,
        rating: score,
        comment: String(comment || "").trim().slice(0, 300),
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: "You have already reviewed this session" });
      }
      throw err;
    }

    await refreshRating(reviewee);

    res.status(201).json({ message: "Review saved" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;