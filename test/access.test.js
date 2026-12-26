// Needs MongoDB: MONGO_URI, or mongodb://127.0.0.1:27017/horizon-test.
const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-secret";
// app.js connects to this when it is imported.
process.env.MONGO_URI ??= "mongodb://127.0.0.1:27017/horizon-test";
const app = require("../app");
const User = require("../src/models/user");
const bcrypt = require("bcryptjs");

let server;
let base;
const tokens = {};

async function status(who, method, path, body) {
  const response = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(who && { authorization: tokens[who] }) },
    body: body && JSON.stringify(body),
  });
  return response.status;
}

async function account(username, role, extra) {
  const user = await User.create({ username, password: "not-used", email: `${username}@example.com`, role, ...extra });
  tokens[username] = jwt.sign({ id: user._id, role }, process.env.JWT_SECRET);
}

test.before(async () => {
  await mongoose.connection.asPromise();
  await mongoose.connection.dropDatabase();
  await account("boss", "admin");
  await account("clerk", "sub-admin");
  await account("gone", "sub-admin", { archived: true });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  server.close();
  await mongoose.disconnect();
});

test("school data needs a signed-in account", async () => {
  for (const path of ["/student/all", "/grade/AllGrades", "/formation/getAllFormations", "/user/all"]) {
    assert.equal(await status(null, "GET", path), 401, path);
  }
  assert.equal(await status(null, "POST", "/user/add", { username: "intruder" }), 401);
  assert.equal(await status("gone", "GET", "/student/all"), 401);
  assert.equal(await status("clerk", "GET", "/student/all"), 200);
});

test("only an administrator manages accounts", async () => {
  assert.equal(await status("clerk", "POST", "/user/add", { username: "x" }), 403);
  assert.equal(await status("clerk", "POST", "/User/ADD", { username: "x" }), 403);
  assert.equal(await status("clerk", "GET", "/user/all"), 403);
  assert.equal(await status("boss", "GET", "/user/all"), 200);
});

test("staff reach their own profile and nobody else's", async () => {
  assert.equal(await status("clerk", "GET", "/user/getById/boss"), 403);
  assert.equal(await status("clerk", "PUT", "/user/updatePassword/boss", { password: "taken-over-1" }), 403);
  assert.equal(await status("clerk", "GET", "/user/getById/clerk"), 200);
});

test("nobody grants themself permissions", async () => {
  await status("clerk", "PUT", "/user/update/clerk", { permissions: ["manage:everything"] });
  assert.equal((await User.findOne({ username: "clerk" })).permissions.length, 0);
});

test("signing in needs the right password and an active account", async () => {
  const password = await bcrypt.hash("right-password-1", 10);
  await User.create({ username: "amal", password, email: "amal@example.com" });
  await User.create({ username: "left", password, email: "left@example.com", status: "inactif" });
  const login = (username, attempt) => status(null, "POST", "/user/login", { username, password: attempt });
  assert.equal(await login("amal", "wrong-password"), 400);
  assert.equal(await login("amal", undefined), 400);
  assert.equal(await login({ $ne: null }, "right-password-1"), 400);
  assert.equal(await login("left", "right-password-1"), 403);
  assert.equal(await login("amal", "right-password-1"), 200);
});
