import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

transporter.verify((err) => {
  if (err) console.error("Email transporter verify failed:", err.message);
  else console.log("Email transporter ready");
});

const formatPrice = (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`;
const formatDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const shortId = (id) => String(id).slice(-8).toUpperCase();

const COLORS = {
  black: "#111111",
  dark: "#171717",
  gray900: "#212121",
  gray700: "#424242",
  gray500: "#737373",
  gray400: "#A3A3A3",
  gray200: "#E5E5E5",
  gray100: "#F5F5F5",
  gray50: "#FAFAFA",
  line: "#E5E5E5",
  accent: "#111111",
  emerald: "#059669",
  emeraldLight: "#ECFDF5",
};

const generateInvoicePDF = (order) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 0 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = 595.28;
    const pad = 40;
    let y = 0;

    const drawLine = (x1, y1, x2, y2, color = COLORS.line, w = 0.7) => {
      doc.save().strokeColor(color).lineWidth(w).moveTo(x1, y1).lineTo(x2, y2).stroke().restore();
    };

    doc.rect(0, 0, W, 6).fill(COLORS.black);
    y = 28;

    doc.fillColor(COLORS.black).font("Helvetica-Bold").fontSize(13).text("Kartify", pad, y);
    doc.fillColor(COLORS.gray500).font("Helvetica").fontSize(7).text("  STORE");
    doc.fillColor(COLORS.gray500).font("Helvetica").fontSize(7).text("Premium essentials - Since 2024", pad, y + 14);

    doc.fillColor(COLORS.black).font("Helvetica-Bold").fontSize(22).text("INVOICE", pad, y, { align: "right" });
    doc.fillColor(COLORS.gray500).font("Helvetica").fontSize(7).text(`# INV-${shortId(order._id)}`, { align: "right" });

    y = 70;
    drawLine(pad, y, W - pad, y);

    y += 14;
    const leftX = pad;
    const rightX = 340;
    const colW = 210;

    doc.fillColor(COLORS.gray500).font("Helvetica-Bold").fontSize(7).text("BILL TO", leftX, y, { characterSpacing: 0.8 });
    doc.fillColor(COLORS.black).font("Helvetica-Bold").fontSize(10).text(order.shippingAddress.fullName || "Customer", leftX, y + 12, { width: colW });
    doc.fillColor(COLORS.gray700).font("Helvetica").fontSize(8).text(order.customerEmail || "", leftX, doc.y + 2, { width: colW });
    doc.text(order.shippingAddress.phone || "", leftX, doc.y + 1, { width: colW });
    doc.moveDown(0.6);
    doc.fillColor(COLORS.gray700).font("Helvetica").fontSize(8).text(order.shippingAddress.addressLine1 || "", leftX, doc.y, { width: colW });
    if (order.shippingAddress.addressLine2) doc.text(order.shippingAddress.addressLine2, leftX, doc.y, { width: colW });
    doc.text(`${order.shippingAddress.city || ""}, ${order.shippingAddress.state || ""} ${order.shippingAddress.postalCode || ""}`, leftX, doc.y, { width: colW });
    doc.text(order.shippingAddress.country || "India", leftX, doc.y, { width: colW });

    const boxY = y;
    const boxH = 108;
    doc.save().roundedRect(rightX, boxY, colW, boxH, 8).fill(COLORS.gray50).strokeColor(COLORS.gray200).lineWidth(0.7).stroke().restore();

    const rx = rightX + 14;
    let ry = boxY + 12;
    const row = (label, value, boldValue = false) => {
      doc.fillColor(COLORS.gray500).font("Helvetica").fontSize(7).text(label, rx, ry, { width: 80 });
      doc.fillColor(COLORS.black).font(boldValue ? "Helvetica-Bold" : "Helvetica").fontSize(8).text(value, rx + 84, ry, { width: 110, align: "right" });
      ry += 12;
    };
    row("Invoice No.", `INV-${shortId(order._id)}`, true);
    row("Order ID", String(order._id).slice(-12).toUpperCase());
    row("Date", formatDate(order.createdAt));
    row("Payment", `${order.paymentMethod || "COD"} - ${order.paymentStatus || "Pending"}`);
    if (order.razorpayPaymentId) row("Txn ID", String(order.razorpayPaymentId).slice(0, 18));
    doc.fillColor(COLORS.emerald).font("Helvetica-Bold").fontSize(7).text("PAID", rx + 84, ry, { width: 110, align: "right" });

    y = boxY + boxH + 18;

    const tableTop = y;
    const cols = { idx: pad, product: pad + 28, qty: 330, price: 390, total: 470 };
    const tableW = W - pad * 2;

    doc.save().roundedRect(pad, y, tableW, 24, 6).fill(COLORS.black).restore();
    doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(7);
    doc.text("#", cols.idx + 8, y + 9, { width: 20 });
    doc.text("PRODUCT", cols.product, y + 9, { width: 180 });
    doc.text("QTY", cols.qty, y + 9, { width: 40, align: "center" });
    doc.text("PRICE", cols.price, y + 9, { width: 70, align: "right" });
    doc.text("AMOUNT", cols.total, y + 9, { width: 70, align: "right" });

    y += 24;

    const rowH = 26;
    order.items.forEach((item, i) => {
      const isAlt = i % 2 === 1;
      if (isAlt) doc.save().rect(pad, y, tableW, rowH).fill("#FAFAFA").restore();
      drawLine(pad, y + rowH, W - pad, y + rowH, COLORS.gray100, 0.5);
      const name = item.product?.name || "Product";
      const displayName = name.length > 38 ? name.slice(0, 38) + "..." : name;
      doc.fillColor(COLORS.gray500).font("Helvetica").fontSize(7).text(String(i + 1).padStart(2, "0"), cols.idx + 8, y + 9, { width: 20 });
      doc.fillColor(COLORS.black).font("Helvetica").fontSize(8).text(displayName, cols.product, y + 9, { width: 180 });
      doc.fillColor(COLORS.gray700).font("Helvetica").fontSize(8).text(String(item.quantity), cols.qty, y + 9, { width: 40, align: "center" });
      doc.text(formatPrice(item.price), cols.price, y + 9, { width: 70, align: "right" });
      doc.fillColor(COLORS.black).font("Helvetica-Bold").fontSize(8).text(formatPrice(item.price * item.quantity), cols.total, y + 9, { width: 70, align: "right" });
      y += rowH;
      if (y > 740) { doc.addPage(); y = 40; }
    });

    doc.save().roundedRect(pad, tableTop, tableW, y - tableTop, 8).strokeColor(COLORS.gray200).lineWidth(0.7).stroke().restore();

    y += 14;

    const totalsX = 320;
    const totalsW = W - pad - totalsX;
    const totalsH = 72;
    doc.save().roundedRect(totalsX, y, totalsW, totalsH, 8).fill(COLORS.gray50).strokeColor(COLORS.gray200).lineWidth(0.7).stroke().restore();
    let ty = y + 12;
    const totals = [
      { label: "Subtotal", value: formatPrice(order.subtotal) },
      { label: "Shipping", value: order.shippingCharge === 0 ? "Free" : formatPrice(order.shippingCharge), color: order.shippingCharge === 0 ? COLORS.emerald : COLORS.black },
      { label: "Total Amount", value: formatPrice(order.totalAmount), bold: true, large: true },
    ];
    totals.forEach((t, idx) => {
      const isLast = idx === totals.length - 1;
      if (isLast) drawLine(totalsX + 12, ty - 4, totalsX + totalsW - 12, ty - 4, COLORS.gray200, 0.5);
      doc.fillColor(COLORS.gray500).font("Helvetica").fontSize(isLast ? 8 : 7).text(t.label, totalsX + 14, ty, { width: 100 });
      doc.fillColor(t.color || COLORS.black).font(isLast ? "Helvetica-Bold" : "Helvetica").fontSize(isLast ? 11 : 8).text(t.value, totalsX + 14, ty, { width: totalsW - 28, align: "right" });
      ty += isLast ? 18 : 14;
    });

    ty += 8;
    const badgeText = order.paymentStatus === "Paid" ? "PAYMENT - PAID" : `PAYMENT - ${String(order.paymentStatus || "PENDING").toUpperCase()}`;
    const badgeColor = order.paymentStatus === "Paid" ? COLORS.emerald : COLORS.gray500;
    doc.fillColor(badgeColor).font("Helvetica-Bold").fontSize(6).text(badgeText, totalsX, ty, { width: totalsW, align: "right", characterSpacing: 0.6 });

    const footerY = 770;
    drawLine(pad, footerY - 18, W - pad, footerY - 18, COLORS.gray200, 0.5);
    doc.fillColor(COLORS.gray700).font("Helvetica-Bold").fontSize(7).text("Thank you for shopping with us!", pad, footerY, { align: "center" });
    doc.fillColor(COLORS.gray500).font("Helvetica").fontSize(6).text(`This is a computer generated invoice. No signature required. - support@yourecommerce.store - +91 90000 00000`, pad, footerY + 10, { align: "center" });
    doc.fillColor(COLORS.gray400).font("Helvetica").fontSize(5).text(`Invoice INV-${shortId(order._id)} - Generated on ${formatDate(new Date())}`, pad, footerY + 20, { align: "center" });

    doc.end();
  });
};

export const sendInvoiceEmail = async (order) => {
  if (!order?.customerEmail) {
    console.error("sendInvoiceEmail skipped: no customerEmail", order?._id);
    return;
  }
  const pdfBuffer = await generateInvoicePDF(order);
  const orderIdShort = shortId(order._id);
  const itemsHtml = order.items.map((item, i) => `
      <tr style="background:${i % 2 === 0 ? "#FFFFFF" : "#FAFAFA"}">
        <td style="padding:12px 16px; font-size:13px; color:#171717; border-bottom:1px solid #F5F5F5;">${item.product?.name || "Product"}</td>
        <td style="padding:12px 16px; font-size:13px; color:#525252; text-align:center; border-bottom:1px solid #F5F5F5;">${item.quantity}</td>
        <td style="padding:12px 16px; font-size:13px; color:#171717; text-align:right; border-bottom:1px solid #F5F5F5;">${formatPrice(item.price)}</td>
        <td style="padding:12px 16px; font-size:13px; font-weight:700; color:#171717; text-align:right; border-bottom:1px solid #F5F5F5;">${formatPrice(item.price * item.quantity)}</td>
      </tr>`).join("");

  await transporter.sendMail({
    from: `"Kartify Store" <${process.env.EMAIL_USER}>`,
    to: order.customerEmail,
    subject: `Invoice INV-${orderIdShort} - Order ${String(order._id).slice(-8).toUpperCase()} - Paid`,
    html: `
<!DOCTYPE html>
<html>
<body style="margin:0; padding:0; background:#FCFCF9; font-family: Inter, Helvetica, Arial, sans-serif;">
  <div style="background:#111111; height:4px;"></div>
  <div style="max-width:640px; margin:24px auto; background:#FFFFFF; border:1px solid #E5E5E5; border-radius:16px; overflow:hidden;">
    <div style="padding:28px 32px; border-bottom:1px solid #F5F5F5; display:flex; justify-content:space-between;">
      <div><div style="font-size:11px; letter-spacing:1.2px; font-weight:700; color:#737373;">Kartify</div><div style="font-size:11px; letter-spacing:1.2px; font-weight:700; color:#171717; margin-top:2px;">STORE</div><div style="font-size:11px; color:#A3A3A3; margin-top:6px;">Premium essentials</div></div>
      <div style="text-align:right;"><div style="font-size:20px; font-weight:800; color:#171717;">INVOICE</div><div style="font-size:11px; color:#737373;">INV-${orderIdShort}</div><div style="margin-top:8px; display:inline-block; background:#ECFDF5; color:#059669; font-size:10px; font-weight:700; padding:4px 8px; border-radius:999px; border:1px solid #A7F3D0;">PAID - ${order.paymentMethod || "CARD"}</div></div>
    </div>
    <div style="padding:28px 32px;">
      <p style="font-size:14px; color:#171717; margin:0;">Hello <strong>${order.shippingAddress.fullName}</strong>,</p>
      <p style="font-size:14px; color:#525252; margin:8px 0 0; line-height:20px;">Thank you for shopping - your payment is confirmed and invoice attached below.</p>
      <div style="display:flex; gap:12px; margin-top:20px;">
        <div style="flex:1; background:#FAFAFA; border:1px solid #E5E5E5; border-radius:12px; padding:14px 16px;"><div style="font-size:10px; font-weight:700; color:#A3A3A3;">ORDER</div><div style="font-size:13px; font-weight:700; margin-top:4px;">#${String(order._id).slice(-12).toUpperCase()}</div><div style="font-size:11px; color:#737373;">${formatDate(order.createdAt)} - ${formatPrice(order.totalAmount)}</div></div>
        <div style="flex:1; background:#FAFAFA; border:1px solid #E5E5E5; border-radius:12px; padding:14px 16px;"><div style="font-size:10px; font-weight:700; color:#A3A3A3;">SHIPS TO</div><div style="font-size:12px; font-weight:600; margin-top:4px;">${order.shippingAddress.fullName}</div><div style="font-size:11px; color:#525252; line-height:14px;">${order.shippingAddress.addressLine1}<br/>${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}</div></div>
      </div>
      <div style="margin-top:24px; border:1px solid #E5E5E5; border-radius:12px; overflow:hidden;">
        <table style="width:100%; border-collapse:collapse;"><thead><tr style="background:#111111;"><th style="text-align:left; padding:10px 16px; font-size:10px; font-weight:700; color:#FFFFFF;">PRODUCT</th><th style="text-align:center; padding:10px 16px; font-size:10px; font-weight:700; color:#FFFFFF;">QTY</th><th style="text-align:right; padding:10px 16px; font-size:10px; font-weight:700; color:#FFFFFF;">PRICE</th><th style="text-align:right; padding:10px 16px; font-size:10px; font-weight:700; color:#FFFFFF;">AMOUNT</th></tr></thead><tbody>${itemsHtml}</tbody></table>
        <div style="background:#FAFAFA; border-top:1px solid #E5E5E5; padding:14px 16px;"><table style="width:100%; font-size:12px;"><tr><td style="color:#737373;">Subtotal</td><td style="text-align:right; font-weight:600;">${formatPrice(order.subtotal)}</td></tr><tr><td style="color:#737373;">Shipping</td><td style="text-align:right; font-weight:700; color:#059669;">Free</td></tr><tr><td colspan="2" style="padding:6px 0;"><div style="height:1px; background:#E5E5E5;"></div></td></tr><tr><td style="font-weight:800;">Total Paid</td><td style="text-align:right; font-weight:800; font-size:14px;">${formatPrice(order.totalAmount)}</td></tr></table></div>
      </div>
      <div style="margin-top:20px; text-align:center;"><a href="${process.env.FRONTEND_URL || "#"}/my-orders" style="display:inline-block; background:#111111; color:#FFFFFF; text-decoration:none; font-size:13px; font-weight:700; padding:11px 22px; border-radius:999px;">View Order</a></div>
    </div>
  </div>
</body>
</html>`,
    attachments: [{ filename: `Invoice-INV-${orderIdShort}.pdf`, content: pdfBuffer, contentType: "application/pdf" }],
  });

  console.log(`Business invoice sent to ${order.customerEmail} for order ${order._id}`);
};

export const sendWelcomeEmail = async (user) => {
  if (!user?.email) return;
  const name = user.name || "there";
  await transporter.sendMail({
    from: `"Kartify" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: `Welcome to Kartify, ${name}`,
    html: `<!DOCTYPE html><html><body style="margin:0; padding:0; background:#FCFCF9; font-family: Inter, Helvetica, Arial, sans-serif;"><div style="background:#111111; height:4px;"></div><div style="max-width:600px; margin:24px auto; background:#FFFFFF; border:1px solid #E5E5E5; border-radius:16px; overflow:hidden;"><div style="padding:32px; text-align:center; border-bottom:1px solid #F5F5F5;"><div style="display:inline-block; background:#111111; color:#FFF; font-size:11px; font-weight:800; padding:6px 12px; border-radius:999px;">KARTIFY</div><h1 style="margin:16px 0 0; font-size:22px; font-weight:800; color:#111111;">Welcome aboard, ${name}!</h1><p style="margin:8px 0 0; font-size:13px; color:#525252;">Your account is ready - premium essentials curated for you.</p></div><div style="padding:28px 32px; text-align:center;"><a href="${process.env.FRONTEND_URL || "#"}/shop" style="display:inline-block; background:#111111; color:#FFFFFF; text-decoration:none; font-size:13px; font-weight:700; padding:12px 24px; border-radius:999px;">Start Shopping</a><div style="font-size:11px; color:#A3A3A3; margin-top:8px;">Your email: ${user.email} - Joined ${formatDate(new Date())}</div></div></div></body></html>`,
  });
};

export const sendLoginEmail = async (user, req) => {
  if (!user?.email) return;
  const time = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const ip = req?.ip || req?.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() || "Unknown IP";
  const ua = req?.headers?.["user-agent"] || "";
  const device = /Mobile|Android|iPhone/i.test(ua) ? "Mobile" : /Tablet|iPad/i.test(ua) ? "Tablet" : "Desktop";
  await transporter.sendMail({
    from: `"Kartify" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: `New login to your Kartify account - ${time}`,
    html: `<!DOCTYPE html><html><body style="margin:0; padding:0; background:#FCFCF9; font-family: Inter, Helvetica, Arial, sans-serif;"><div style="background:#111111; height:4px;"></div><div style="max-width:600px; margin:24px auto; background:#FFFFFF; border:1px solid #E5E5E5; border-radius:16px; overflow:hidden;"><div style="padding:24px 32px; border-bottom:1px solid #F5F5F5; display:flex; justify-content:space-between;"><div style="font-size:11px; font-weight:800; color:#111111;">KARTIFY - SECURITY</div><div style="font-size:10px; font-weight:700; color:#059669; background:#ECFDF5; border:1px solid #A7F3D0; padding:4px 8px; border-radius:999px;">LOGIN ALERT</div></div><div style="padding:28px 32px;"><h2 style="margin:0; font-size:18px; font-weight:800; color:#111111;">New login detected</h2><p style="margin:8px 0 0; font-size:14px; color:#525252;">Hi ${user.name || "there"}, your account was just accessed.</p><div style="margin-top:20px; background:#111111; border-radius:12px; padding:16px; color:#FFF;"><div style="display:flex; gap:12px;"><div><div style="font-size:10px; color:#A3A3A3; font-weight:700;">TIME</div><div style="font-size:13px; font-weight:700; margin-top:4px;">${time}</div></div><div><div style="font-size:10px; color:#A3A3A3; font-weight:700;">DEVICE</div><div style="font-size:13px; font-weight:700; margin-top:4px;">${device}</div></div><div><div style="font-size:10px; color:#A3A3A3; font-weight:700;">IP</div><div style="font-size:13px; font-weight:700; margin-top:4px;">${ip}</div></div></div></div></div></div></body></html>`,
  });
};

export const sendPasswordChangedEmail = async (user, req) => {
  if (!user?.email) return;
  const time = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const ip = req?.ip || req?.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() || "Unknown";
  await transporter.sendMail({
    from: `"Kartify Security" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: `Your password was changed - ${time}`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
        <div style="background:#111827;color:white;padding:14px 20px;font-weight:700;font-size:12px;letter-spacing:0.8px">KARTIFY SECURITY</div>
        <div style="padding:24px">
          <h2 style="margin:0;font-size:16px;color:#111827">Password changed successfully</h2>
          <p style="font-size:13px;color:#4b5563;line-height:20px;margin-top:8px">Hi ${user.name || "there"},</p>
          <p style="font-size:13px;color:#4b5563;line-height:20px">Your password was changed on <strong>${time}</strong> from IP ${ip}.</p>
          <div style="margin-top:16px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px;font-size:12px;color:#991b1b"><strong>Wasn't you?</strong> Reset your password immediately and contact support at ${process.env.EMAIL_USER}.</div>
          <p style="font-size:11px;color:#9ca3af;margin-top:16px">If you made this change, you can ignore this email.</p>
        </div>
      </div>
    `,
  });
  console.log(`Password change email sent to ${user.email}`);
};
