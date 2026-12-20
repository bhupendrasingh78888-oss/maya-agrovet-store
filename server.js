const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const products = {
  rice: "चावल",
  wheat: "गेहूँ",
  atta: "आटा",
  maida: "मैदा",
  suji: "सूजी",
  besan: "बेसन",
  poha: "पोहा",
  murmura: "मुरमुरा",
  dalia: "दलिया",
  chana: "चना",
  arhar: "अरहर दाल",
  moong: "मूंग दाल",
  masoor: "मसूर दाल",
  urad: "उड़द दाल",
  chana_dal: "चना दाल",
  rajma: "राजमा",
  kabuli_chana: "काबुली चना",
  lobia: "लोबिया",
  almonds: "बादाम",
  cashews: "काजू",
  raisins: "किशमिश",
  walnuts: "अखरोट",
  pistachios: "पिस्ता",
  dates: "खजूर",
  peanuts: "मूंगफली",
  makhana: "मखाना",
  sattu: "सत्तू",
  sabudana: "साबूदाना",
  vermicelli: "सेवई",
  coconut: "सूखा नारियल",
  turmeric: "हल्दी",
  chilli: "लाल मिर्च",
  coriander: "धनिया",
  cumin: "जीरा",
  garam_masala: "गरम मसाला",
  black_pepper: "काली मिर्च",
  mustard_oil: "सरसों तेल",
  refined_oil: "रिफाइंड तेल",
  ghee: "घी",
  sugar: "चीनी",
  jaggery: "गुड़",
  salt: "नमक"
};

const prices = {};
const MIN_QTY = 25;

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

app.get("/api/products", (req, res) => {
  res.json(Object.entries(products).map(([id, name]) => ({
    id, name, price: prices[id] ?? null,
    priceOnRequest: prices[id] == null,
    min: MIN_QTY
  })));
});

app.get("/api/config", (req, res) => {
  res.json({ key: process.env.RAZORPAY_KEY_ID || "" });
});

app.post("/api/create-order", async (req, res) => {
  try {
    const { items } = req.body || {};
    if (!Array.isArray(items) || !items.length || items.length > 50) {
      return res.status(400).json({ error: "Invalid cart" });
    }

    let total = 0;
    for (const item of items) {
      const qty = Number(item.qty);
      if (!products[item.id] || !Number.isInteger(qty) ||
          qty < MIN_QTY || qty > 10000 ||
          prices[item.id] == null) {
        return res.status(400).json({
          error: "Product rate not set or invalid quantity. Please request a quotation."
        });
      }
      total += prices[item.id] * qty;
    }

    if (!Number.isSafeInteger(total) || total <= 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    const order = await razorpay.orders.create({
      amount: total * 100,
      currency: "INR",
      receipt: "maya_" + Date.now()
    });

    res.json({ orderId: order.id, amount: order.amount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Unable to create payment order" });
  }
});

app.post("/api/verify-payment", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature ||
      !process.env.RAZORPAY_KEY_SECRET) {
    return res.status(400).json({ success: false });
  }

  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(razorpay_order_id + "|" + razorpay_payment_id)
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(razorpay_signature);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ success: false });
  }

  res.json({ success: true, paymentId: razorpay_payment_id });
});

const PORT = process.env.PORT || 30000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`MAYA AGROVET running on port ${PORT}`);
});
