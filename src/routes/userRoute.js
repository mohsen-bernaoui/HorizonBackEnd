const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const subAdminController = require("../controllers/subAdminController");
const {
  auth,
  checkPermissions,
  checkToken,
} = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");

router.post("/add", userController.register);
router.post("/login", userController.login);
router.get("/logout", userController.LogOut);
router.get("/refresh-token", userController.refreshToken);
router.get(
  "/student",
  checkToken,
  auth,
  logApiUsage,
  checkPermissions("manage:students"),
  userController.student
);
router.get("/all", userController.get_All_Users);
router.put("/updateStatus/:username", userController.Update_Status);

router.get("/getById/:username", subAdminController.getUserProfile);
router.put("/update/:username", subAdminController.updateUserProfile);
router.put(
  "/updatePassword/:username",
  checkToken,
  logApiUsage,
  subAdminController.UpdatePassword
);
router.get(
  "/get_All_Users_admin",
  checkToken,
  logApiUsage,
  userController.get_All_Users_admin
);
router.put(
  "/archive",
  subAdminController.ArchiveUser
);

router.get("/checkRole", checkToken, logApiUsage, subAdminController.CheckRole);
module.exports = router;
