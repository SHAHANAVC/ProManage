import request from "supertest";
import app from "../index.js";
import mongoose from "mongoose";

describe("GET /", () => {
  afterAll(async () => {
    // Close mongoose connection after tests if it was opened
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  it("should return API is running message", async () => {
    const res = await request(app).get("/");
    expect(res.statusCode).toBe(200);
    expect(res.text).toBe("API is running...");
  });
});
