import request from "supertest";
import app from "../index.js";
import mongoose from "mongoose";

describe("API Core System & Middleware Integration Tests", () => {
  afterAll(async () => {
    // Close mongoose connection after tests if it was opened
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  describe("GET /", () => {
    it("should return API status 200 and running message", async () => {
      const res = await request(app).get("/");
      expect(res.statusCode).toBe(200);
      expect(res.text).toBe("API is running...");
    });
  });

  describe("404 Error Handler", () => {
    it("should handle undefined routes with 404 status and JSON error format", async () => {
      const res = await request(app).get("/api/non-existent-route-xyz");
      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Not Found");
    });
  });

  describe("Authentication Flow Validation", () => {
    it("should return 400 Bad Request when login body is missing email/password", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({});
      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe("Email and password required");
    });
  });

  describe("RBAC Authorization Security Guard", () => {
    it("should block unauthenticated request to protected endpoint /api/staff/projects with 401", async () => {
      const res = await request(app).get("/api/staff/projects");
      expect(res.statusCode).toBe(401);
      expect(res.body.message).toContain("Not authorized");
    });
  });
});
