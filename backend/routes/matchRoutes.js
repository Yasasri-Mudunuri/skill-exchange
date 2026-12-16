const express = require("express");
const User = require("../models/User");
const Connection = require("../models/Connection");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const normalize = (text) => String(text || "").trim().toLowerCase();

// GET people whose skills match mine
router.get("/suggestions", authMiddleware, async (req, res) => {
  try {
    const me = await User.findById(req.userId).select("-password");
    if (!me) {
      return res.status(404).json({ message: "User not found" });
    }

    const myOffered = new Set((me.skillsOffered || []).map((s) => normalize(s.skillName)));
    const myWanted = new Set((me.skillsWanted || []).map((s) => normalize(s.skillName)));

    // Nothing to match on until the user adds skills
    if (myOffered.size === 0 && myWanted.size === 0) {
      return res.status(200).json([]);
    }

    const others = await User.find({ _id: { $ne: me._id } }).select(
      "name location bio skillsOffered skillsWanted rating totalReviews"
    );

    // My existing requests/connections, keyed by the other person's id
    const myConnections = await Connection.find({
      $or: [{ requester: me._id }, { recipient: me._id }],
    });
    const connectionByUser = {};
    myConnections.forEach((c) => {
      const iAmRequester = String(c.requester) === String(me._id);
      const otherId = String(iAmRequester ? c.recipient : c.requester);
      connectionByUser[otherId] = {
        id: c._id,
        status: c.status,
        direction: iAmRequester ? "sent" : "received",
      };
    });

    const results = others
      .map((other) => {
        // Skills they can teach me (I want them)
        const canTeachMe = (other.skillsOffered || []).filter((s) =>
          myWanted.has(normalize(s.skillName))
        );
        // Skills I can teach them (they want them)
        const wantsFromMe = (other.skillsWanted || []).filter((s) =>
          myOffered.has(normalize(s.skillName))
        );

        if (canTeachMe.length === 0 && wantsFromMe.length === 0) return null;

        const matchType =
          canTeachMe.length > 0 && wantsFromMe.length > 0 ? "direct" : "one-way";

        const sameLocation =
          normalize(me.location) !== "" &&
          normalize(me.location) === normalize(other.location);

        let score = (canTeachMe.length + wantsFromMe.length) * 10;
        if (matchType === "direct") score += 20;
        if (sameLocation) score += 5;

        return {
          user: {
            id: other._id,
            name: other.name,
            location: other.location,
            bio: other.bio,
            rating: other.rating,
            totalReviews: other.totalReviews,
          },
          canTeachMe: canTeachMe.map((s) => ({ skillName: s.skillName, level: s.level })),
          wantsFromMe: wantsFromMe.map((s) => ({ skillName: s.skillName, level: s.level })),
          matchType,
          sameLocation,
          score,
          connection: connectionByUser[String(other._id)] || null,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;