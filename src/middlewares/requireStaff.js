const jwt = require("jsonwebtoken");
const User = require("../models/user");

// Reachable without signing in.
const PUBLIC = [/^\/$/, /^\/user\/(login|logout|refresh-token)\/?$/i];
// Account management and the activity log. Express ignores case in routes, so these do too.
const ADMIN_ONLY = [/^\/user\/(add|all|archive|get_All_Users_admin)\/?$/i, /^\/user\/updateStatus\//i, /^\/logger\//i];
// A person's own profile and password, or any of them for an administrator.
const OWN_ACCOUNT = /^\/user\/(?:getById|update|updatePassword)\/([^/]+)/i;

/** Every other route needs a signed-in, active staff account. */
module.exports = async function requireStaff(req, res, next) {
  if (req.method === "OPTIONS" || PUBLIC.some((route) => route.test(req.path))) return next();
  let user;
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const { id } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    user = await User.findById(id);
  } catch {
    return res.status(401).json({ message: "Please sign in" });
  }
  if (!user || user.archived || user.status === "inactif") {
    return res.status(401).json({ message: "Please sign in" });
  }
  req.user = { id: String(user._id), username: user.username, role: user.role, permissions: user.permissions };
  if (user.role === "admin") return next();

  const own = OWN_ACCOUNT.exec(req.path);
  if (ADMIN_ONLY.some((route) => route.test(req.path)) || (own && decodeURIComponent(own[1]) !== user.username)) {
    return res.status(403).json({ message: "Permission denied" });
  }
  // Nobody grants themself permissions.
  if (req.body) delete req.body.permissions;
  next();
};
