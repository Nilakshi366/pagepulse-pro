const request = require("supertest");
const app = require("../index");

describe("PagePulse API Tests", () => {

  test("Should reject missing URL", async () => {
    const response = await request(app)
      .get("/audit");

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
  });


  test("Should reject invalid URL", async () => {
    const response = await request(app)
      .get("/audit?url=test");

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
  });


  test("Should audit a valid URL", async () => {
    const response = await request(app)
      .get("/audit?url=https://google.com");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
  });

});