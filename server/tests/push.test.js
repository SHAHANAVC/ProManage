import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import PushSubscription from "../models/PushSubscription.js";
import Notification from "../models/Notification.js";
import Staff from "../models/staff.js";
import {
  __setPushTestHooks,
  buildPushPayload,
  getVapidPublicKey,
  removePushSubscription,
  sendPushNotificationToUser,
  upsertPushSubscription,
} from "../services/pushService.js";
import {
  createNotificationInternal,
  getVapidPublicKeyHandler,
  notifySuperAdmins,
  subscribeToPush,
  unsubscribeFromPush,
} from "../controllers/notificationController.js";

const createMockRes = () => {
  let statusCode = 200;
  let jsonBody = null;
  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(body) {
      jsonBody = body;
      return res;
    },
  };
  return {
    res,
    getStatus: () => statusCode,
    getJson: () => jsonBody,
  };
};

describe("Web Push Service & Notification Controller Tests", () => {
  const originalFind = PushSubscription.find;
  const originalFindOneAndUpdate = PushSubscription.findOneAndUpdate;
  const originalDeleteMany = PushSubscription.deleteMany;
  const originalNotifCreate = Notification.create;
  const originalStaffFind = Staff.find;

  const prevPub = process.env.VAPID_PUBLIC_KEY;
  const prevPriv = process.env.VAPID_PRIVATE_KEY;
  const prevSub = process.env.VAPID_SUBJECT;

  beforeEach(() => {
    process.env.VAPID_PUBLIC_KEY = "BTestPublicKeyValueForUnitTests1234567890";
    process.env.VAPID_PRIVATE_KEY = "TestPrivateKeySecretShouldNeverLeak";
    process.env.VAPID_SUBJECT = "mailto:test@promanage.app";
  });

  afterEach(() => {
    PushSubscription.find = originalFind;
    PushSubscription.findOneAndUpdate = originalFindOneAndUpdate;
    PushSubscription.deleteMany = originalDeleteMany;
    Notification.create = originalNotifCreate;
    Staff.find = originalStaffFind;
    __setPushTestHooks();

    if (prevPub === undefined) delete process.env.VAPID_PUBLIC_KEY;
    else process.env.VAPID_PUBLIC_KEY = prevPub;

    if (prevPriv === undefined) delete process.env.VAPID_PRIVATE_KEY;
    else process.env.VAPID_PRIVATE_KEY = prevPriv;

    if (prevSub === undefined) delete process.env.VAPID_SUBJECT;
    else process.env.VAPID_SUBJECT = prevSub;
  });

  it("returns only VAPID public key and never exposes private key", async () => {
    assert.equal(getVapidPublicKey(), "BTestPublicKeyValueForUnitTests1234567890");

    const { res, getStatus, getJson } = createMockRes();
    __setPushTestHooks({
      client: { setVapidDetails: () => {}, sendNotification: async () => {} },
      bypassDbCheck: true,
    });

    await getVapidPublicKeyHandler({ user: { _id: "u1", role: "staff" } }, res);

    assert.equal(getStatus(), 200);
    const body = getJson();
    assert.equal(body.success, true);
    assert.equal(body.publicKey, "BTestPublicKeyValueForUnitTests1234567890");
    assert.equal(JSON.stringify(body).includes("TestPrivateKeySecretShouldNeverLeak"), false);
  });

  it("saves push subscriptions with user and role across multiple devices", async () => {
    const savedCalls = [];
    PushSubscription.findOneAndUpdate = async (filter, update, opts) => {
      savedCalls.push({ filter, update, opts });
      return { _id: `sub_${savedCalls.length}`, ...update.$set };
    };

    const req = {
      user: { _id: "staff_1", role: "teamlead" },
      headers: { "user-agent": "Chrome/130" },
      body: {
        subscription: {
          endpoint: "https://fcm.googleapis.com/fcm/send/device-1",
          expirationTime: null,
          keys: { p256dh: "key-p256dh", auth: "key-auth" },
        },
      },
    };
    const { res, getStatus, getJson } = createMockRes();
    await subscribeToPush(req, res);

    assert.equal(getStatus(), 201);
    assert.equal(getJson().success, true);
    assert.equal(savedCalls.length, 1);
    assert.equal(savedCalls[0].filter.endpoint, "https://fcm.googleapis.com/fcm/send/device-1");
    assert.equal(savedCalls[0].update.$set.role, "teamlead");
    assert.equal(savedCalls[0].opts.upsert, true);
  });

  it("rejects invalid subscription payloads with 400", async () => {
    const req = { user: { _id: "u1", role: "admin" }, headers: {}, body: { endpoint: "" } };
    const { res, getStatus, getJson } = createMockRes();
    await subscribeToPush(req, res);

    assert.equal(getStatus(), 400);
    assert.equal(getJson().success, false);
  });

  it("removes a user's push subscription via unsubscribe endpoint", async () => {
    let deleteQuery = null;
    PushSubscription.deleteMany = async (query) => {
      deleteQuery = query;
      return { deletedCount: 1 };
    };

    const req = {
      user: { _id: "u1", role: "staff" },
      body: { endpoint: "https://fcm.googleapis.com/fcm/send/device-1" },
    };
    const { res, getStatus, getJson } = createMockRes();
    await unsubscribeFromPush(req, res);

    assert.equal(getStatus(), 200);
    assert.equal(getJson().success, true);
    assert.equal(getJson().deletedCount, 1);
    assert.deepEqual(deleteQuery, {
      user: "u1",
      endpoint: "https://fcm.googleapis.com/fcm/send/device-1",
    });
  });

  it("sends push to multiple devices, deduplicates endpoints, and removes 404/410 subscriptions", async () => {
    const deliveredTo = [];
    const deletedFilterHistory = [];

    __setPushTestHooks({
      client: {
        setVapidDetails: () => {},
        sendNotification: async (target, payload) => {
          if (target.endpoint.includes("expired-410")) {
            const err = new Error("Gone");
            err.statusCode = 410;
            throw err;
          }
          if (target.endpoint.includes("missing-404")) {
            const err = new Error("Not Found");
            err.statusCode = 404;
            throw err;
          }
          deliveredTo.push({ endpoint: target.endpoint, payload: JSON.parse(payload) });
        },
      },
      bypassDbCheck: true,
    });

    PushSubscription.find = async () => [
      {
        _id: "sub_valid",
        endpoint: "https://push.example/valid-1",
        keys: { p256dh: "p1", auth: "a1" },
      },
      {
        _id: "sub_valid_dup",
        endpoint: "https://push.example/valid-1", // duplicate endpoint
        keys: { p256dh: "p1", auth: "a1" },
      },
      {
        _id: "sub_expired",
        endpoint: "https://push.example/expired-410",
        keys: { p256dh: "p2", auth: "a2" },
      },
      {
        _id: "sub_missing",
        endpoint: "https://push.example/missing-404",
        keys: { p256dh: "p3", auth: "a3" },
      },
    ];

    PushSubscription.deleteMany = async (query) => {
      deletedFilterHistory.push(query);
      return { deletedCount: query._id.$in.length };
    };

    const result = await sendPushNotificationToUser("user-123", {
      notificationId: "notif-1",
      title: "New Task Assigned",
      message: "Review PR",
      type: "task",
      link: "tasks",
    });

    assert.equal(result.sent, 1);
    assert.equal(result.removed, 2);
    assert.equal(deliveredTo.length, 1);
    assert.equal(deliveredTo[0].payload.title, "New Task Assigned");
    assert.equal(deliveredTo[0].payload.tag, "promanage-notif-1");
    assert.deepEqual(deletedFilterHistory[0]._id.$in, ["sub_expired", "sub_missing"]);
  });

  it("creates only one Notification record per recipient and sends push for notifySuperAdmins", async () => {
    const createdRecords = [];
    const sentEndpoints = [];

    __setPushTestHooks({
      client: {
        setVapidDetails: () => {},
        sendNotification: async (target) => {
          sentEndpoints.push(target.endpoint);
        },
      },
      bypassDbCheck: true,
    });

    Notification.create = async (doc) => {
      const saved = { _id: `n_${createdRecords.length + 1}`, ...doc };
      createdRecords.push(saved);
      return saved;
    };

    Staff.find = () => ({
      select: async () => [
        { _id: "sa1", email: "sa1@test.com" },
        { _id: "sa1", email: "sa1@test.com" }, // duplicate in query result guard
        { _id: "sa2", email: "sa2@test.com" },
      ],
    });

    PushSubscription.find = async (query) => [
      {
        _id: `sub_${query.user}`,
        endpoint: `https://push.example/${query.user}`,
        keys: { p256dh: "p", auth: "a" },
      },
    ];

    await notifySuperAdmins({
      title: "Payment Recorded",
      message: "₹5000 received",
      type: "payment",
      link: "/admin/payment",
    });

    assert.equal(createdRecords.length, 2);
    assert.deepEqual(sentEndpoints, ["https://push.example/sa1", "https://push.example/sa2"]);
  });

  it("buildPushPayload formats payload consistently and upsert/remove helpers validate inputs", async () => {
    const payload = JSON.parse(
      buildPushPayload({ notificationId: "abc", title: "Hi", message: "Msg", type: "task", link: "tasks" })
    );
    assert.equal(payload.tag, "promanage-abc");
    assert.equal(payload.data.link, "tasks");

    await assert.rejects(() => upsertPushSubscription({ userId: "u1", subscription: {} }));
    const emptyRemove = await removePushSubscription({ userId: "u1", endpoint: "" });
    assert.equal(emptyRemove.deletedCount, 0);
  });
});
