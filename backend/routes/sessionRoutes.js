const express = require("express");
const mongoose = require("mongoose");
const Session = require("../models/Session");
const Connection = require("../models/Connection");
const Review = require("../models/Review");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const isId = (id) => mongoose.Types.ObjectId.isValid(id);

const cleanText = (value, max) => String(value || "").trim().slice(0, max);

// Returns the date if it is valid and in the future, otherwise null
const futureDate = (value) => {
  const date = new Date(value);
  if (isNaN(date.getTime()) || date <= new Date()) return null;
  return date;
};

// The teacher gives a meeting link (online) or a place (in person)
const checkMeetingInfo = (value, mode) => {
  const text = cleanText(value, 300);
  if (!text) {
    return { error: mode === "online" ? "Add the meeting link" : "Add the place to meet" };
  }
  if (mode === "online" && !/^https?:\/\/\S+$/i.test(text)) {
    return { error: "Paste the full meeting link, starting with http:// or https://" };
  }
  return { value: text };
};

// Loads a session and works out whether I am the learner or the teacher in it
const getMySession = async (req, res) => {
  if (!isId(req.params.id)) {
    res.status(400).json({ message: "Invalid session" });
    return null;
  }

  const session = await Session.findById(req.params.id);
  if (!session) {
    res.status(404).json({ message: "Session not found" });
    return null;
  }

  const isLearner = String(session.proposer) === String(req.userId);
  const isTeacher = String(session.invitee) === String(req.userId);
  if (!isLearner && !isTeacher) {
    res.status(403).json({ message: "This is not your session" });
    return null;
  }

  return { session, isLearner, isTeacher };
};

// REQUEST a session (the learner asks a connected person to teach)
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { connectionId, topic, startsAt, durationMinutes, mode, note } = req.body;

    if (!isId(connectionId)) {
      return res.status(400).json({ message: "Choose a person to learn from" });
    }

    const cleanTopic = cleanText(topic, 100);
    if (!cleanTopic) {
      return res.status(400).json({ message: "Enter what you want to learn (up to 100 characters)" });
    }

    const start = futureDate(startsAt);
    if (!start) {
      return res.status(400).json({ message: "Pick a date and time in the future" });
    }

    const duration = Number(durationMinutes);
    if (!Number.isInteger(duration) || duration < 15 || duration > 240) {
      return res.status(400).json({ message: "Duration must be between 15 and 240 minutes" });
    }

    if (!["online", "in-person"].includes(mode)) {
      return res.status(400).json({ message: "Choose online or in person" });
    }

    const connection = await Connection.findById(connectionId);
    if (!connection || connection.status !== "accepted") {
      return res.status(400).json({ message: "You can only request sessions from people you are connected with" });
    }

    const iAmRequester = String(connection.requester) === String(req.userId);
    const iAmRecipient = String(connection.recipient) === String(req.userId);
    if (!iAmRequester && !iAmRecipient) {
      return res.status(403).json({ message: "This connection is not yours" });
    }

    const teacherId = iAmRequester ? connection.recipient : connection.requester;

    const session = await Session.create({
      connection: connection._id,
      proposer: req.userId,
      invitee: teacherId,
      topic: cleanTopic,
      startsAt: start,
      requestedStartsAt: start,
      durationMinutes: duration,
      mode,
      note: cleanText(note, 300),
    });

    res.status(201).json({ id: session._id, status: session.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// LIST all my sessions (with my role, and the reviews I gave and received)
router.get("/", authMiddleware, async (req, res) => {
  try {
    const sessions = await Session.find({
      $or: [{ proposer: req.userId }, { invitee: req.userId }],
    })
      .populate("proposer invitee", "name location")
      .sort({ startsAt: 1 });

    const reviews = await Review.find({
      session: { $in: sessions.map((s) => s._id) },
    });

    const result = sessions
      .filter((s) => s.proposer && s.invitee) // skip if a user was deleted
      .map((s) => {
        const iAmLearner = String(s.proposer._id) === String(req.userId);
        const other = iAmLearner ? s.invitee : s.proposer;

        const myReview = reviews.find(
          (r) => String(r.session) === String(s._id) && String(r.reviewer) === String(req.userId)
        );
        const receivedReview = reviews.find(
          (r) => String(r.session) === String(s._id) && String(r.reviewee) === String(req.userId)
        );

        return {
          id: s._id,
          topic: s.topic,
          startsAt: s.startsAt,
          requestedStartsAt: s.requestedStartsAt || s.startsAt,
          durationMinutes: s.durationMinutes,
          mode: s.mode,
          note: s.note,
          meetingLink: s.meetingLink,
          teacherMessage: s.teacherMessage,
          status: s.status,
          role: iAmLearner ? "learner" : "teacher",
          other: { id: other._id, name: other.name, location: other.location },
          myReview: myReview ? { rating: myReview.rating, comment: myReview.comment } : null,
          receivedReview: receivedReview
            ? { rating: receivedReview.rating, comment: receivedReview.comment }
            : null,
        };
      });

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// TEACHER accepts the requested time and shares the link / place
router.put("/:id/accept", authMiddleware, async (req, res) => {
  try {
    const found = await getMySession(req, res);
    if (!found) return;
    const { session, isTeacher } = found;

    if (!isTeacher) {
      return res.status(400).json({ message: "Only the person asked to teach can accept" });
    }
    if (session.status !== "pending") {
      return res.status(400).json({ message: "This request has already been answered" });
    }
    if (session.startsAt <= new Date()) {
      return res.status(400).json({ message: "This time has already passed" });
    }

    const info = checkMeetingInfo(req.body.meetingLink, session.mode);
    if (info.error) {
      return res.status(400).json({ message: info.error });
    }

    session.meetingLink = info.value;
    session.status = "confirmed";
    await session.save();

    res.status(200).json({ id: session._id, status: session.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// TEACHER suggests another time (with a message and the link / place)
router.put("/:id/suggest", authMiddleware, async (req, res) => {
  try {
    const found = await getMySession(req, res);
    if (!found) return;
    const { session, isTeacher } = found;

    if (!isTeacher) {
      return res.status(400).json({ message: "Only the person asked to teach can suggest a new time" });
    }
    if (session.status !== "pending") {
      return res.status(400).json({ message: "This request has already been answered" });
    }

    const newStart = futureDate(req.body.startsAt);
    if (!newStart) {
      return res.status(400).json({ message: "Pick a new date and time in the future" });
    }

    const info = checkMeetingInfo(req.body.meetingLink, session.mode);
    if (info.error) {
      return res.status(400).json({ message: info.error });
    }

    session.startsAt = newStart;
    session.meetingLink = info.value;
    session.teacherMessage = cleanText(req.body.message, 300);
    session.status = "counter";
    await session.save();

    res.status(200).json({ id: session._id, status: session.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// DECLINE: the teacher declines a request (with a message),
// or the learner turns down the time the teacher suggested
router.put("/:id/decline", authMiddleware, async (req, res) => {
  try {
    const found = await getMySession(req, res);
    if (!found) return;
    const { session, isLearner, isTeacher } = found;

    if (session.status === "pending") {
      if (!isTeacher) {
        return res.status(400).json({ message: "Only the person asked to teach can decline this request" });
      }
      session.teacherMessage = cleanText(req.body.message, 300);
    } else if (session.status === "counter") {
      if (!isLearner) {
        return res.status(400).json({ message: "Only the person who asked for the session can turn down the new time" });
      }
    } else {
      return res.status(400).json({ message: "This session can no longer be declined" });
    }

    session.status = "declined";
    await session.save();

    res.status(200).json({ id: session._id, status: session.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// LEARNER accepts the new time the teacher suggested
router.put("/:id/accept-time", authMiddleware, async (req, res) => {
  try {
    const found = await getMySession(req, res);
    if (!found) return;
    const { session, isLearner } = found;

    if (!isLearner) {
      return res.status(400).json({ message: "Only the person who asked for the session can accept the new time" });
    }
    if (session.status !== "counter") {
      return res.status(400).json({ message: "There is no new time to accept" });
    }
    if (session.startsAt <= new Date()) {
      return res.status(400).json({ message: "This time has already passed" });
    }

    session.status = "confirmed";
    await session.save();

    res.status(200).json({ id: session._id, status: session.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// CANCEL (withdraw a request, withdraw a suggestion, or cancel a confirmed session)
router.put("/:id/cancel", authMiddleware, async (req, res) => {
  try {
    const found = await getMySession(req, res);
    if (!found) return;
    const { session } = found;

    if (!["pending", "counter", "confirmed"].includes(session.status)) {
      return res.status(400).json({ message: "This session can no longer be cancelled" });
    }

    session.status = "cancelled";
    await session.save();

    res.status(200).json({ id: session._id, status: session.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// COMPLETE a confirmed session once its time has passed (only the teacher can do this)
router.put("/:id/complete", authMiddleware, async (req, res) => {
  try {
    const found = await getMySession(req, res);
    if (!found) return;
    const { session, isTeacher } = found;

    if (!isTeacher) {
      return res.status(400).json({ message: "Only the teacher can mark a session as completed" });
    }
    if (session.status !== "confirmed") {
      return res.status(400).json({ message: "Only confirmed sessions can be completed" });
    }
    if (session.startsAt > new Date()) {
      return res.status(400).json({ message: "The session has not happened yet" });
    }

    session.status = "completed";
    await session.save();

    res.status(200).json({ id: session._id, status: session.status });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;