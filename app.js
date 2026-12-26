const express = require("express");
const requireStaff = require("./src/middlewares/requireStaff");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./src/configs/database");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");

const userRoute = require("./src/routes/userRoute");
const studentRoute = require("./src/routes/studentRoute");
const classController = require("./src/routes/classesRoute");
const TeacherRoutes = require("./src/routes/TeacherRoute");
const formationRoutes = require("./src/routes/formationRoute");
const payementRoutes = require("./src/routes/paymentRoute");
const invoiceRoutes = require("./src/routes/invoiceRoute");
const courseRoutes = require("./src/routes/courseRoute");
const absencesRoute = require("./src/routes/absencesRoute");
const gradeRoute = require("./src/routes/gradeRoute");
const scheduleRouts = require("./src/routes/scheduleRouter");
const salleRouts = require("./src/routes/salleRoutes");
const AdminDashboardRoutes = require("./src/routes/AdminDashboardRoute");
const diplomaRoute = require("./src/routes/diplomaRoute");
const LoggerRoute = require("./src/routes/LoggerRoute");
const app = express();
const PORT = process.env.PORT || 3000;

const corsOptions = {
  // Comma separated list of the front ends allowed to call this API.
  origin: (process.env.CLIENT_ORIGIN || "https://horizon-formation.vercel.app,https://horizon-front-end-two.vercel.app,http://localhost:5173").split(","),
  credentials: true,
  methods: "GET,POST,PUT,DELETE,OPTIONS,HEAD,PATCH",
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Access-Control-Allow-Credentials",
    "Access-Control-Allow-Origin",
  ],
};
app.use(cors(corsOptions));
app.use(cookieParser());
connectDB();
app.get("/", (req, res) => {
  res.send("backend server is running");
});
app.use(express.json());
app.use(requireStaff);
app.use("/user", userRoute);
app.use("/student", studentRoute);
app.use("/classes", classController);
app.use("/teacher", TeacherRoutes);
app.use("/course", courseRoutes);
app.use("/formation", formationRoutes);
app.use("/grade", gradeRoute);
app.use("/schedule", scheduleRouts);
app.use("/salle", salleRouts);
app.use("/payment", payementRoutes);
app.use("/invoice", invoiceRoutes);
app.use("/admin-dashboard", AdminDashboardRoutes);
app.use("/absence", absencesRoute);
app.use("/diploma", diplomaRoute);
app.use("/logger", LoggerRoute);
// Tests import the app without opening a port.
if (require.main === module) {
  app.listen(PORT, (error) => {
    if (!error)
      console.log(
        "Server is Successfully Running, and App is listening on port " + PORT
      );
    else console.log("Error occurred, server can't start", error);
  });
}

module.exports = app;
