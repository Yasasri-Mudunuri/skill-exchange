const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Only accept plain text (blocks objects like {"$ne": null} sent as an email)
const asText = (value) => (typeof value === "string" ? value.trim() : "");

// Emails are compared without caring about capital letters
const findByEmail = (email) =>
  User.findOne({ email }).collation({ locale: "en", strength: 2 });

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const name = asText(req.body.name);
    const email = asText(req.body.email).toLowerCase();
    const location = asText(req.body.location);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (name.length < 3 || name.length > 50) {
      return res.status(400).json({ message: "Name must be 3 to 50 characters" });
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 100) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (location.length < 2 || location.length > 100) {
      return res.status(400).json({ message: "Enter your location (2 to 100 characters)" });
    }
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: "Password must be 8 to 72 characters" });
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({ message: "Password must include at least one letter and one number" });
    }

    const existingUser = await findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      location,
    });

    try {
      await newUser.save();
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: "User already exists with this email" });
      }
      throw err;
    }

    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const email = asText(req.body.email).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ message: "Enter your email and password" });
    }

    const user = await findByEmail(email);
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        location: user.location,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// GET LOGGED-IN USER (protected route)
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;