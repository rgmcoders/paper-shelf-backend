import jwt from "jsonwebtoken";
import User from "../model/User.js";

export const middlewareToProtect = async (req, res, next) => {
  try {
    const token = req.headers.authorization.split(" ")[1];
    
    if (!token) {
     return res.status(401).json({ success: false, message: "Token not provided!" })
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found!" });
    }

    if (user.status === "block") {
      return res.status(403).json({ success: false, message: "Your account is blocked!" });
    }

    req.user = user;
    next();
  }catch (error) {
    // console.log(" >>>>>>>>>>>>> :  middlewareToProtect call  " , error);
   return res.status(401).json({ success: false, message: "Invalid / Expired token!" })
  }
}



export const authorize = (role) => {
  return (req, res, next) => {
    if (req.user.role !== role) {
      log(" >>>>>>>>>>>>> :  authorize call  " , req.user.role, role);
      return res.status(403).json({
        success: false,
        message: `Access denied. Only ${role}s are allowed.`
      });
    }
    next();
  };
};

