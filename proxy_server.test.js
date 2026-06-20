const request = require("supertest");
const https = require("https");
const { EventEmitter } = require("events");
const app = require("./proxy_server");

jest.mock("https");

describe("GET /playtime/:userId", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("should proxy valid JSON from the Roblox API", async () => {
        const mockData = { stats: [{ type: "playtime", value: 12345 }] };

        https.get.mockImplementation((url, options, callback) => {
            const response = new EventEmitter();
            callback(response);
            process.nextTick(() => {
                response.emit("data", JSON.stringify(mockData));
                response.emit("end");
            });
            return { on: jest.fn().mockReturnThis() };
        });

        const res = await request(app).get("/playtime/123456");

        expect(res.status).toBe(200);
        expect(res.body).toEqual(mockData);
        expect(https.get).toHaveBeenCalledWith(
            "https://userstatistics.roblox.com/v1/users/123456/stats",
            { headers: { "Accept": "application/json" } },
            expect.any(Function)
        );
    });

    it("should return 500 when the upstream response is not valid JSON", async () => {
        const invalidBody = "not-json<html>oops</html>";

        https.get.mockImplementation((url, options, callback) => {
            const response = new EventEmitter();
            callback(response);
            process.nextTick(() => {
                response.emit("data", invalidBody);
                response.emit("end");
            });
            return { on: jest.fn().mockReturnThis() };
        });

        const res = await request(app).get("/playtime/999");

        expect(res.status).toBe(500);
        expect(res.body).toEqual({
            error: "Failed to parse response",
            raw: invalidBody,
        });
    });

    it("should return 500 when the HTTPS request emits an error", async () => {
        https.get.mockImplementation(() => {
            const req = new EventEmitter();
            process.nextTick(() => {
                req.emit("error", new Error("ECONNREFUSED"));
            });
            return req;
        });

        const res = await request(app).get("/playtime/111");

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: "ECONNREFUSED" });
    });

    it("should handle multi-chunk responses correctly", async () => {
        const mockData = { multi: "chunk" };
        const fullBody = JSON.stringify(mockData);
        const chunk1 = fullBody.slice(0, 8);
        const chunk2 = fullBody.slice(8);

        https.get.mockImplementation((url, options, callback) => {
            const response = new EventEmitter();
            callback(response);
            process.nextTick(() => {
                response.emit("data", chunk1);
                response.emit("data", chunk2);
                response.emit("end");
            });
            return { on: jest.fn().mockReturnThis() };
        });

        const res = await request(app).get("/playtime/222");

        expect(res.status).toBe(200);
        expect(res.body).toEqual(mockData);
    });

    it("should interpolate different userId values into the upstream URL", async () => {
        https.get.mockImplementation((url, options, callback) => {
            const response = new EventEmitter();
            callback(response);
            process.nextTick(() => {
                response.emit("data", JSON.stringify({ ok: true }));
                response.emit("end");
            });
            return { on: jest.fn().mockReturnThis() };
        });

        await request(app).get("/playtime/9876543210");

        expect(https.get).toHaveBeenCalledWith(
            "https://userstatistics.roblox.com/v1/users/9876543210/stats",
            expect.any(Object),
            expect.any(Function)
        );
    });

    it("should return 404 for unknown routes", async () => {
        const res = await request(app).get("/unknown-route");
        expect(res.status).toBe(404);
    });
});
