const admin = require("firebase-admin");
const functions = require("firebase-functions");
const dotenv = require("dotenv");
const Razorpay = require("razorpay");
const crypto = require("crypto");

dotenv.config();
admin.initializeApp();

const db = admin.firestore();
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

const ORDER_STATUSES = new Set([
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled"
]);

async function computePricingFromOrder(order) {
  const validatedItems = [];
  let subtotal = 0;
  let currency = "inr";

  for (const item of order.items) {
    if (!item.id || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new functions.https.HttpsError("invalid-argument", "Invalid cart items.");
    }

    const productSnap = await db.collection("products").doc(item.id).get();
    if (!productSnap.exists) {
      throw new functions.https.HttpsError("not-found", `Product ${item.id} not found.`);
    }
    const product = productSnap.data();

    if (product.stock < item.quantity) {
      throw new functions.https.HttpsError(
        "failed-precondition",
        `Insufficient stock for ${product.name}.`
      );
    }

    currency = (product.currency || "inr").toLowerCase();
    validatedItems.push({
      id: item.id,
      name: product.name,
      quantity: item.quantity,
      unitPrice: product.price,
      currency
    });
    subtotal += product.price * item.quantity;
  }

  const shipping = subtotal > 10000 ? 0 : 999;
  const tax = Math.round(subtotal * 0.08);
  const total = subtotal + shipping + tax;
  return { validatedItems, pricing: { subtotal, shipping, tax, total, currency } };
}

async function deductInventoryIfNeeded(orderRef, orderData) {
  if (orderData.stockDeducted) return;

  await db.runTransaction(async (tx) => {
    const freshOrder = await tx.get(orderRef);
    if (!freshOrder.exists) return;
    const latestOrder = freshOrder.data();
    if (latestOrder.stockDeducted) return;

    for (const item of latestOrder.items || []) {
      const productRef = db.collection("products").doc(item.id);
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists) {
        throw new functions.https.HttpsError("not-found", `Product ${item.id} not found.`);
      }
      const product = productSnap.data();
      if (product.stock < item.quantity) {
        throw new functions.https.HttpsError(
          "failed-precondition",
          `Insufficient stock for ${product.name}.`
        );
      }
      tx.update(productRef, { stock: product.stock - item.quantity });
    }

    tx.update(orderRef, {
      stockDeducted: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
}

async function markOrderPaid(orderId, paymentId, source) {
  const orderRef = db.collection("orders").doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) return;
  const order = orderSnap.data();

  await deductInventoryIfNeeded(orderRef, order);

  await orderRef.update({
    paymentStatus: "paid",
    status: "processing",
    razorpayPaymentId: paymentId,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    statusHistory: admin.firestore.FieldValue.arrayUnion({
      status: "processing",
      changedAt: new Date().toISOString(),
      changedBy: source
    })
  });
}

exports.createRazorpayOrder = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError("unauthenticated", "Authentication required.");
  }

  const { orderId } = data;
  if (!orderId) {
    throw new functions.https.HttpsError("invalid-argument", "orderId is required.");
  }

  const orderRef = db.collection("orders").doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new functions.https.HttpsError("not-found", "Order not found.");
  }

  const order = orderSnap.data();
  if (order.userId !== context.auth.uid) {
    throw new functions.https.HttpsError("permission-denied", "Not allowed.");
  }
  if (!order.items?.length) {
    throw new functions.https.HttpsError("failed-precondition", "Order has no items.");
  }

  const { pricing } = await computePricingFromOrder(order);
  const gatewayOrder = await razorpay.orders.create({
    amount: pricing.total,
    currency: pricing.currency.toUpperCase(),
    receipt: `order_${orderId.slice(0, 30)}`,
    notes: {
      orderId,
      userId: context.auth.uid
    }
  });

  await orderRef.update({
    pricing,
    paymentGateway: "razorpay",
    paymentStatus: "created",
    razorpayOrderId: gatewayOrder.id,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  return {
    razorpayOrderId: gatewayOrder.id,
    amount: gatewayOrder.amount,
    currency: gatewayOrder.currency,
    keyId: process.env.RAZORPAY_KEY_ID
  };
});

exports.verifyRazorpayPayment = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError("unauthenticated", "Authentication required.");
  }

  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = data;
  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw new functions.https.HttpsError("invalid-argument", "Missing payment verification fields.");
  }

  const orderRef = db.collection("orders").doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new functions.https.HttpsError("not-found", "Order not found.");
  }
  const order = orderSnap.data();
  if (order.userId !== context.auth.uid) {
    throw new functions.https.HttpsError("permission-denied", "Not allowed.");
  }
  if (order.razorpayOrderId !== razorpayOrderId) {
    throw new functions.https.HttpsError("failed-precondition", "Order mismatch.");
  }

  const digest = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const signatureOk =
    digest.length === razorpaySignature.length &&
    crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(razorpaySignature));

  if (!signatureOk) {
    await orderRef.update({
      paymentStatus: "failed",
      status: "payment_failed",
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    throw new functions.https.HttpsError("permission-denied", "Invalid payment signature.");
  }

  await markOrderPaid(orderId, razorpayPaymentId, "razorpay_verify");
  return { ok: true };
});

exports.updateOrderStatus = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError("unauthenticated", "Authentication required.");
  }
  if (!context.auth.token.admin) {
    throw new functions.https.HttpsError("permission-denied", "Admin required.");
  }

  const { orderId, status } = data;
  if (!orderId || !status || !ORDER_STATUSES.has(status)) {
    throw new functions.https.HttpsError("invalid-argument", "Invalid orderId or status.");
  }

  const orderRef = db.collection("orders").doc(orderId);
  await orderRef.update({
    status,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    statusHistory: admin.firestore.FieldValue.arrayUnion({
      status,
      changedAt: new Date().toISOString(),
      changedBy: context.auth.uid
    })
  });
  return { ok: true };
});

exports.razorpayWebhook = functions.https.onRequest(async (req, res) => {
  const signature = req.headers["x-razorpay-signature"];
  if (!signature) {
    res.status(400).send("Missing x-razorpay-signature header.");
    return;
  }

  const digest = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(req.rawBody)
    .digest("hex");

  const signatureOk =
    digest.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));

  if (!signatureOk) {
    res.status(400).send("Invalid webhook signature.");
    return;
  }

  const eventType = req.body?.event;
  const paymentEntity = req.body?.payload?.payment?.entity;
  const notes = paymentEntity?.notes || {};
  const orderId = notes.orderId;

  if (eventType === "payment.captured" && orderId) {
    await markOrderPaid(orderId, paymentEntity.id, "razorpay_webhook");
  }

  if (eventType === "payment.failed" && orderId) {
    await db.collection("orders").doc(orderId).update({
      paymentStatus: "failed",
      status: "payment_failed",
      razorpayPaymentId: paymentEntity?.id || null,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }

  res.json({ received: true });
});
