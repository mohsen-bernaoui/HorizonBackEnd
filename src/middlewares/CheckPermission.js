const jwt = require("jsonwebtoken");

const checkPermissionsAndRole = (req, res, next) => {
    try {
      // Extract token from Authorization header
      const token = req.headers.authorization;
      if (!token) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      // Verify and decode token
      const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decodedToken;
      const { role, permissions } = req.user;

      // Admins have unrestricted access
      if (role === "admin") {
        return next();
      }

      // Skip permission check for GET requests
      if (req.method === "GET") {
        return next();
      }

      // Extract resource from the URL baseUrl
      const { baseUrl, method } = req;
      const resource = getResourceFromPath(baseUrl);
      if (!resource) {
        return res.status(400).json({ message: "Invalid resource" });
      }

      // Determine required permission based on method and resource
      const actionPermission = getPermissionByMethod(method, resource);
      if (
        permissions.includes(`manage:${resource}`) ||
        permissions.includes(actionPermission)
      ) {
        return next();
      }

      return res.status(403).json({ message: "Permission denied" });
    } catch (error) {
      console.error("Token verification error:", error);
      return res.status(401).json({ message: "Invalid token" });
    }
 
};

// Helper function to determine resource from the URL baseUrl
const getResourceFromPath = (baseUrl) => {
  if (baseUrl.includes("student")) return "student";
  if (baseUrl.includes("teacher")) return "teacher";
  return null;
};

// Helper function to map HTTP methods to permissions
const getPermissionByMethod = (method, resource) => {
  switch (method) {
    case "POST":
      return `add:${resource}`;
    case "PUT":
      return `edit:${resource}`;
    case "DELETE":
      return `delete:${resource}`;
    default:
      return null;
  }
};

module.exports = { checkPermissionsAndRole };
