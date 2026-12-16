const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    connection: { type: mongoose.Schema.Types.ObjectId, ref: "Connection", required: true },
    // proposer = the learner who asked for the session
    proposer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // invitee = the teacher who was asked
    invitee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    topic: { type: String, required: true, maxlength: 100 },
    // The time currently on the table (changes if the teacher suggests another time)
    startsAt: { type: Date, required: true },
    // The time the learner originally asked for
    requestedStartsAt: { type: Date },
    durationMinutes: { type: Number, required: true, min: 15, max: 240 },
    mode: { type: String, enum: ["online", "in-person"], default: "online" },
    // Optional message from the learner to the teacher
    note: { type: String, default: "", maxlength: 300 },
    // Meeting link (online) or place (in person), given by the teacher
    meetingLink: { type: String, default: "", maxlength: 300 },
    // Message from the teacher when suggesting another time or declining
    teacherMessage: { type: String, default: "", maxlength: 300 },
    status: {
      type: String,
      enum: ["pending", "counter", "confirmed", "declined", "cancelled", "completed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Session", sessionSchema);