const express = require("express");
const User = require("../models/User");
const Connection = require("../models/Connection");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const normalize = (text) => String(text || "").trim().toLowerCase();

// SEARCH people by skill
// ?type=teach|learn  &skills=python,excel  &location=vizag
router.get("/people", authMiddleware, async (req, res) => {
  try {
    const type = req.query.type === "learn" ? "learn" : "teach";
    const terms = String(req.query.skills || "")
      .split(",")
      .map(normalize)
      .filter(Boolean)
      .slice(0, 10);
    const locationQuery = normalize(req.query.location);

    const users = await User.find({ _id: { $ne: req.userId } })
      .select("name location bio skillsOffered skillsWanted rating totalReviews")
      .limit(500);

    // My existing requests/connections, keyed by the other person's id
    const myConnections = await Connection.find({
      $or: [{ requester: req.userId }, { recipient: req.userId }],
    });
    const connectionByUser = {};
    myConnections.forEach((c) => {
      const iAmRequester = String(c.requester) === String(req.userId);
      const otherId = String(iAmRequester ? c.recipient : c.requester);
      connectionByUser[otherId] = {
        id: c._id,
        status: c.status,
        direction: iAmRequester ? "sent" : "received",
      };
    });

    const results = users
      .map((u) => {
        // Which list are we searching: skills they teach, or skills they want to learn
        const list = (type === "teach" ? u.skillsOffered : u.skillsWanted) || [];
        if (list.length === 0) return null;

        if (locationQuery && !normalize(u.location).includes(locationQuery)) return null;

        // How many of the searched skills does this person have?
        const matchedTerms = terms.filter((term) =>
          list.some((s) => normalize(s.skillName).includes(term))
        ).length;
        if (terms.length > 0 && matchedTerms === 0) return null;

        const matchedSkills = terms.length
          ? list
              .filter((s) => terms.some((term) => normalize(s.skillName).includes(term)))
              .map((s) => s.skillName)
          : [];

        return {
          user: {
            id: u._id,
            name: u.name,
            location: u.location,
            bio: u.bio,
            rating: u.rating,
            totalReviews: u.totalReviews,
          },
          skillsOffered: (u.skillsOffered || []).map((s) => ({ skillName: s.skillName, level: s.level })),
          skillsWanted: (u.skillsWanted || []).map((s) => ({ skillName: s.skillName, level: s.level })),
          matchedSkills,
          matchedTerms,
          connection: connectionByUser[String(u._id)] || null,
        };
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          b.matchedTerms - a.matchedTerms ||
          b.user.rating - a.user.rating ||
          b.user.totalReviews - a.user.totalReviews ||
          String(a.user.name).localeCompare(String(b.user.name))
      )
      .slice(0, 50);

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;