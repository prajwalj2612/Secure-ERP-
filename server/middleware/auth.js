const jwt = require("jsonwebtoken");
const User = require("../models/User");

const auth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json("Access denied");
  }

  // Strip "Bearer " prefix sent by the React frontend
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : authHeader;

  try {
    // Must match the secret used in auth.js login route: "secretKey"
    const decoded = jwt.verify(token, "secretKey");
    
    console.log("Decoded JWT:", decoded);
    
    // Fetch full user from database to get all fields including department
    // JWT token contains 'id' field (from auth.js line 82)
    const user = await User.findById(decoded.id);
    
    if (!user) {
      console.error("User not found with ID:", decoded.id);
      return res.status(404).json("User not found");
    }
    
    console.log("Full user loaded from DB:", {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department
    });
    
    // Attach full user object to request
    req.user = user;
    next();
  } catch (err) {
    console.error("Auth error:", err);
    res.status(400).json("Invalid Token");
  }
};

module.exports = auth;
