const express = require("express");
const mongoose = require("mongoose");
const Connection = require("../models/Connection");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// SEND a request
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { recipientId, message } = req.body;

    if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({ message: "Invalid user" });
    }
    if (String(recipientId) === String(req.userId)) {
      return res.status(400).json({ message: "You cannot connect with yourself" });
    }

    const recipient = await User.findById(recipientId).select("_id");
    if (!recipient) {
      return res.status(404).json({ message: "User not found" });
    }

    // Is there already a request between these two people (either direction)?
    const existing = await Connection.findOne({
      $or: [
        { requester: req.userId, recipient: recipientId },
        { requester: recipientId, recipient: req.userId },
      ],
    });

    if (existing) {
      if (existing.status === "accepted") {
        return res.status(400).json({ message: "You are already connected" });
      }
      if (existing.status === "pending") {
        return res.status(400).json({ message: "A request is already pending" });
      }
      return res.status(400).json({ message: "This request was declined earlier" });
    }

    const connection = await Connection.create({
      requester: req.userId,
      recipient: recipientId,
      message: String(message || "").trim().slice(0, 300),
    });

    res.status(201).json({ id: connection._id, status: connection.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// LIST all my requests and connections
router.get("/", authMiddleware, async (req, res) => {
  try {
    const connections = await Connection.find({
      $or: [{ requester: req.userId }, { recipient: req.userId }],
    })
      .populate("requester recipient", "name location")
      .sort({ updatedAt: -1 });

    const result = connections
      .filter((c) => c.requester && c.recipient) // skip if a user was deleted
      .map((c) => {
        const iAmRequester = String(c.requester._id) === String(req.userId);
        const other = iAmRequester ? c.recipient : c.requester;
        return {
          id: c._id,
          status: c.status,
          direction: iAmRequester ? "sent" : "received",
          message: c.message,
          createdAt: c.createdAt,
          other: { id: other._id, name: other.name, location: other.location },
        };
      });

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ACCEPT or DECLINE (only the person who received the request)
const respond = (newStatus) => async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request" });
    }

    const connection = await Connection.findById(req.params.id);
    if (!connection) {
      return res.status(404).json({ message: "Request not found" });
    }
    if (String(connection.recipient) !== String(req.userId)) {
      return res.status(403).json({ message: "Only the person who received the request can respond" });
    }
    if (connection.status !== "pending") {
      return res.status(400).json({ message: "This request has already been answered" });
    }

    connection.status = newStatus;
    await connection.save();

    res.status(200).json({ id: connection._id, status: connection.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

router.put("/:id/accept", authMiddleware, respond("accepted"));
router.put("/:id/decline", authMiddleware, respond("declined"));

module.exports = router;