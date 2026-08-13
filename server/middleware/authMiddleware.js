import tokenService from "../utils/tokenService.js";
import Staff from "../models/staff.js";
import RefreshToken from "../models/refreshToken.js";

export const protect = async (req, res, next) => {
  try {
    const token = tokenService.extractTokenFromHeader(req.headers.authorization);
    
    if (!token) {
      return res.status(401).json({ message: "Not authorized, no token" });
    }

    // Verify token using service
    const decoded = tokenService.verifyAccessToken(token);
    
    // Get staff data
    const staff = await Staff.findById(decoded.id).select('-password -refreshToken');
    
    if (!staff) {
      return res.status(401).json({ message: "Not authorized, staff not found" });
    }

    req.user = staff;
    next();

  } catch (error) {
    console.error('Auth middleware error:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      const refreshToken = req.cookies?.refreshToken || req.headers['x-refresh-token'];
      
      if (!refreshToken) {
        return res.status(401).json({ message: "Token expired and no refresh token provided" });
      }

      try {
        const storedToken = await RefreshToken.findOne({ token: refreshToken });
        if (!storedToken) {
          return res.status(401).json({ message: "Refresh token invalid" });
        }

        // Try to verify refresh token directly (no collection check needed)
        const decodedRefresh = tokenService.verifyRefreshToken(refreshToken);
        const staffFromRefresh = await Staff.findById(decodedRefresh.id).select('-password -refreshToken');
        if (!staffFromRefresh) {
          return res.status(401).json({ message: "Invalid refresh token" });
        }
        const newAccessToken = tokenService.generateAccessToken(staffFromRefresh._id, staffFromRefresh.role);
        res.setHeader('Authorization', `Bearer ${newAccessToken}`);
        req.user = staffFromRefresh;
        return next();
      } catch (refreshError) {
        return res.status(401).json({ message: "Refresh token expired or invalid" });
      }
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: "Invalid token" });
    }
    
    res.status(401).json({ message: "Not authorized" });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "User role not authorized" });
    }
    next();
  };
};