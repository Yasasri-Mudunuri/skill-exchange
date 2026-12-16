require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Connection = require("./models/Connection");
const Session = require("./models/Session");
const Review = require("./models/Review");

// Every demo account uses this password (demo data only)
const DEMO_PASSWORD = "Demo@1234";
const MEET_LINK = "https://meet.example.com/skill-exchange-demo";

// A date N days from today at a given hour (negative N = in the past)
const inDays = (days, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const people = [
  {
    key: "ravi",
    name: "Ravi Teja",
    email: "ravi.teja@example.com",
    location: "Visakhapatnam",
    bio: "Weekend guitarist and hobby photographer. Keen to pick up Python and Excel for my new job.",
    offered: [["Guitar", "Expert"], ["Photography", "Intermediate"]],
    wanted: [["Python Programming", "Beginner"], ["Excel", "Beginner"]],
  },
  {
    key: "meghana",
    name: "Meghana Reddy",
    email: "meghana.reddy@example.com",
    location: "Visakhapatnam",
    bio: "Software engineer who enjoys explaining code in simple words. Always wanted to play the guitar.",
    offered: [["Python Programming", "Intermediate"], ["Machine Learning", "Beginner"]],
    wanted: [["Guitar", "Beginner"], ["Spoken English", "Intermediate"]],
  },
  {
    key: "karthik",
    name: "Karthik Varma",
    email: "karthik.varma@example.com",
    location: "Visakhapatnam",
    bio: "Finance analyst. Spreadsheet nerd who is now learning to present better and take better photos.",
    offered: [["Excel", "Expert"], ["Public Speaking", "Intermediate"]],
    wanted: [["Photography", "Beginner"], ["Python Programming", "Beginner"]],
  },
  {
    key: "sneha",
    name: "Sneha Pillai",
    email: "sneha.pillai@example.com",
    location: "Vijayawada",
    bio: "English teacher and home cook. Looking to learn data skills for my school's reports.",
    offered: [["Spoken English", "Expert"], ["Cooking", "Intermediate"]],
    wanted: [["Excel", "Beginner"], ["Machine Learning", "Beginner"]],
  },
  {
    key: "arjun",
    name: "Arjun Das",
    email: "arjun.das@example.com",
    location: "Visakhapatnam",
    bio: "Freelance photographer and video editor. Learning to cook and speak confidently on camera.",
    offered: [["Photography", "Expert"], ["Video Editing", "Intermediate"]],
    wanted: [["Cooking", "Beginner"], ["Public Speaking", "Beginner"]],
  },
  {
    key: "divya",
    name: "Divya Sharma",
    email: "divya.sharma@example.com",
    location: "Guntur",
    bio: "Yoga instructor and cooking enthusiast. Wants to learn guitar and improve spoken English.",
    offered: [["Cooking", "Expert"], ["Yoga", "Intermediate"]],
    wanted: [["Guitar", "Beginner"], ["Spoken English", "Beginner"]],
  },
];

const run = async () => {
  const args = process.argv.slice(2);

  if (!args.includes("--yes")) {
    console.log("This deletes ALL data in the database and adds demo data.");
    console.log("Run it again with:  npm run seed -- --yes");
    process.exit(0);
  }

  const uri = process.env.MONGO_URI || "";
  const isLocal = /localhost|127\.0\.0\.1/.test(uri);
  if (!isLocal && !args.includes("--remote")) {
    console.log("MONGO_URI is not a local database. Add --remote if you really want to reset it.");
    process.exit(1);
  }

  await mongoose.connect(uri);

  // Start clean
  await Review.deleteMany({});
  await Session.deleteMany({});
  await Connection.deleteMany({});
  await User.deleteMany({});

  // Users
  const hashed = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = {};
  for (const p of people) {
    users[p.key] = await User.create({
      name: p.name,
      email: p.email,
      password: hashed,
      location: p.location,
      bio: p.bio,
      skillsOffered: p.offered.map(([skillName, level]) => ({ skillName, level })),
      skillsWanted: p.wanted.map(([skillName, level]) => ({ skillName, level })),
    });
  }

  // Connections
  const meghanaRavi = await Connection.create({
    requester: users.meghana._id,
    recipient: users.ravi._id,
    status: "accepted",
    message: "Hi Ravi, I would love to learn guitar from you. I can teach you Python in return.",
  });
  await Connection.create({
    requester: users.karthik._id,
    recipient: users.ravi._id,
    status: "pending",
    message: "Excel for photography? I can teach you pivot tables and formulas.",
  });
  await Connection.create({
    requester: users.ravi._id,
    recipient: users.arjun._id,
    status: "pending",
    message: "Hi Arjun, could you teach me portrait photography?",
  });

  // Sessions (the learner is the "proposer", the teacher is the "invitee")
  const pythonBasics = await Session.create({
    connection: meghanaRavi._id,
    proposer: users.ravi._id,
    invitee: users.meghana._id,
    topic: "Python basics",
    startsAt: inDays(-3, 18),
    requestedStartsAt: inDays(-3, 18),
    durationMinutes: 60,
    mode: "online",
    note: "I am a complete beginner.",
    meetingLink: MEET_LINK,
    status: "completed",
  });

  const guitarChords = await Session.create({
    connection: meghanaRavi._id,
    proposer: users.meghana._id,
    invitee: users.ravi._id,
    topic: "Guitar chords for beginners",
    startsAt: inDays(-6, 17),
    requestedStartsAt: inDays(-6, 17),
    durationMinutes: 60,
    mode: "online",
    meetingLink: MEET_LINK,
    status: "completed",
  });

  await Session.create({
    connection: meghanaRavi._id,
    proposer: users.ravi._id,
    invitee: users.meghana._id,
    topic: "Python: lists and dictionaries",
    startsAt: inDays(3, 18),
    requestedStartsAt: inDays(3, 18),
    durationMinutes: 60,
    mode: "online",
    meetingLink: MEET_LINK,
    status: "confirmed",
  });

  await Session.create({
    connection: meghanaRavi._id,
    proposer: users.meghana._id,
    invitee: users.ravi._id,
    topic: "Guitar strumming patterns",
    startsAt: inDays(5, 17),
    requestedStartsAt: inDays(5, 17),
    durationMinutes: 45,
    mode: "online",
    note: "Can we do an evening slot?",
    status: "pending",
  });

  await Session.create({
    connection: meghanaRavi._id,
    proposer: users.ravi._id,
    invitee: users.meghana._id,
    topic: "Introduction to machine learning",
    startsAt: inDays(4, 19),
    requestedStartsAt: inDays(2, 10),
    durationMinutes: 60,
    mode: "online",
    teacherMessage: "I have a meeting that morning. The evening works better for me.",
    meetingLink: MEET_LINK,
    status: "counter",
  });

  // Reviews (only the learner reviews the teacher)
  await Review.create({
    session: pythonBasics._id,
    reviewer: users.ravi._id,
    reviewee: users.meghana._id,
    rating: 5,
    comment: "Explained loops and functions with simple examples. Very patient.",
  });
  await Review.create({
    session: guitarChords._id,
    reviewer: users.meghana._id,
    reviewee: users.ravi._id,
    rating: 4,
    comment: "Clear teacher with good practice exercises.",
  });

  // Ratings shown on profiles
  const reviews = await Review.find();
  for (const user of Object.values(users)) {
    const received = reviews.filter((r) => String(r.reviewee) === String(user._id));
    if (received.length === 0) continue;
    const average = received.reduce((sum, r) => sum + r.rating, 0) / received.length;
    await User.findByIdAndUpdate(user._id, {
      rating: Math.round(average * 10) / 10,
      totalReviews: received.length,
    });
  }

  console.log("Demo data created.");
  console.log("Main demo login:  ravi.teja@example.com  /  " + DEMO_PASSWORD);
  console.log("Other accounts:   meghana.reddy, karthik.varma, sneha.pillai, arjun.das, divya.sharma  (@example.com, same password)");

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});