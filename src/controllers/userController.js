const User = require("../models/user");
const logger = require("../models/Log");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const register = async (req, res) => {
  // let token = req.headers.authorization;
  // let decoded = jwt.verify(token, process.env.JWT_SECRET);
  // if (decoded.role === "sub-admin") {
  //   return res.status(403).json({ message: "Only The Admin Can Add a User" });
  // }
  const {
    username,
    password,
    email,
    firstName,
    lastName,
    dob,
    gender,
    phone,
    address,
  } = req.body;
  try {
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Username or email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      username,
      password: hashedPassword,
      email,
      firstName,
      lastName,
      dob,
      gender,
      phone,
      address,
    });

    await newUser.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Error registering user:", error); // Log any errors that occur
    res.status(500).json({ message: "Server error", error });
  }
};

const login = async (req, res) => {
  // Plain strings only: an object here would be read as a query.
  const username = String(req.body.username ?? "");
  const password = String(req.body.password ?? "");

  try {
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(400).json({ message: "Nom d'utulisateur Invalide !" });
    }

    if (user.status === "inactif" || user.archived === true) {
      return res
        .status(403)
        .json({ message: "Veuillez Contacter l'adminstration " });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Mot de Passe Invalide" });
    }

    const { token, refreshToken } = generateTokens(user);
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    });
    res.status(200).json({ token });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

const LogOut = async (req, res) => {
  res.cookie("refreshToken", "", {
    maxAge: 0,
  });
  res.status(200).json({ message: "User logged out" });
};

const refreshToken = (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken || refreshToken === "undefined") {
    return res.status(401).json({ message: "No refresh token provided" });
  }

  try {
    const decodedRefreshToken = jwt.verify(
      refreshToken,
      process.env.JWT_SECRET
    );
    const newAccessToken = jwt.sign(
      {
        id: decodedRefreshToken.id,
        username: decodedRefreshToken.username,
        role: decodedRefreshToken.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "12h" }
    );
    res.json({ token: newAccessToken });
  } catch (err) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
};

const TokenVerification = async (req, res) => {
  const token = req.body.token;
  try {
    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    res.status(200).json({ valid: true });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ valid: false, message: "Token expired" });
    }
    res.status(401).json({ valid: false, message: "Token invalid" });
  }
};

const student = (req, res) => {
  res.status(200).json({ message: "Student function accessed successfully" });
};

const getUsers = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);

    if (!user || user.role !== "sub-admin") {
      return res.status(403).json({
        message: "Forbidden: You do not have access to this resource",
      });
    }

    const users = await User.find({ _id: { $ne: userId } });
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

const get_All_Users = async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: "admin" }});
    //dont add the password
    users.forEach((user) => {
      user.password = undefined;
    });
    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
  }
};
const get_All_Users_admin = async (req, res) => {
  try {
    // Fetch users who are not sub-admins and are active, selecting only required fields
    const users = await User.find({
      role: { $ne: "sub_admin" },
      status: { $ne: "inactif" },
    }).select("username _id"); // Specify the fields you want to return

    // Get the user IDs from the fetched users
    const userIds = users.map((user) => user._id);

    // Find logs that match the user IDs
    const logs = await logger.find({
      userId: { $in: userIds }, // Only include users that have logs
    });

    // Create a Set of user IDs from logs to easily check which users have logs
    const loggedUserIds = new Set(logs.map((log) => log.userId.toString()));

    // Filter users to only include those who have logs
    const usersWithLogs = users.filter((user) =>
      loggedUserIds.has(user._id.toString())
    );

    // Map to include only the minimal user details
    const minimalUsersWithLogs = usersWithLogs.map((user) => ({
      userId: user._id, // Include ID
      username: user.username, // Include name
      // Add other fields as necessary
    }));
    res.json(minimalUsersWithLogs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
};
const Update_Status = async (req, res) => {
  const { username } = req.params;
  const { status } = req.body;  

  try {
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    const newStatus = user.status === "actif" ? "inactif" : "actif";
    user.status = newStatus;
    
    await user.save();

    if (user.status === newStatus) {
      return res.status(200).json({
        message: "Statut de l'utilisateur mis à jour avec succès"
      });
    } else {
      return res.status(500).json({ message: "Erreur lors de la mise à jour du statut" });
    }
  } catch (error) {
    console.error("Error updating status:", error);
    res.status(500).json({ message: "Erreur serveur", error });
  }
};


module.exports = {
  register,
  login,
  TokenVerification,
  student,
  getUsers,
  get_All_Users,
  Update_Status,
  LogOut,
  refreshToken,
  get_All_Users_admin,
};
const generateTokens = (user) => {
  const token = jwt.sign(
    {
      id: user._id,
      username: user.username,
      role: user.role,
      status: user.status,
    },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );
  const refreshToken = jwt.sign(
    {
      id: user._id,
      username: user.username,
      role: user.role,
      status: user.status,
    },
    process.env.JWT_SECRET,
    { expiresIn: "24h" }
  );
  return { token, refreshToken };
};
