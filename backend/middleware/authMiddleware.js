const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Token is not valid" });
  }

  try {
    // The account must still exist (it may have been removed after the token was issued)
    const exists = await User.exists({ _id: decoded.id });
    if (!exists) {
      return res.status(401).json({ message: "Account no longer exists" });
    }

    req.userId = decoded.id;
    next();
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = authMiddleware;