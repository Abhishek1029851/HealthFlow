import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import app from "../app.js";

let server;
let apiUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  apiUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("login attempts do not consume patient or doctor registration limits", async () => {
  const request = (path) =>
    fetch(`${apiUrl}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:5173",
      },
      body: JSON.stringify({}),
    });

  let response;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    response = await request("/login");
    assert.equal(response.status, 400);
  }

  response = await request("/login");
  assert.equal(response.status, 429);
  assert.equal((await response.json()).error.code, "AUTH_RATE_LIMITED");

  response = await request("/register/patient");
  assert.equal(response.status, 400);

  response = await request("/register/doctor");
  assert.equal(response.status, 400);
});
