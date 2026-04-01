import Mailgen from "mailgen";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// 🔹 Mailgen setup
const mailGenerator = new Mailgen({
  theme: "default",
  product: {
    name: "Digital Afterlife",
    link: "https://yourapp.com",
  },
});

// 🔹 Nodemailer setup (FIXED 🚀)
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // TLS
  auth: {
    user: process.env.EMAIL_USER?.trim(),
    pass: process.env.EMAIL_PASS?.trim(),
  },
  authMethod: "LOGIN", // 🔥 fixes PLAIN error
});

// 🔹 Verify SMTP connection (VERY USEFUL)
transporter.verify((err, success) => {
  if (err) {
    console.error("SMTP Connection Error ❌", err);
  } else {
    console.log("SMTP Ready ✅");
  }
});

// 🔹 Send OTP Email
export const sendOTPEmail = async ({ to, name, otp }) => {
  try {
    // 🔍 Debug logs
    console.log("EMAIL_USER:", `"${process.env.EMAIL_USER}"`);
    console.log(
      "EMAIL_PASS:",
      process.env.EMAIL_PASS ? "Loaded ✅" : "Missing ❌"
    );

    // 🔹 Email structure
    const email = {
      body: {
        name,
        intro: "Your OTP for verification is:",
        table: {
          data: [
            {
              "OTP Code": otp,
            },
          ],
        },
        outro: "This OTP is valid for 5 minutes.",
      },
    };

    // 🔹 Generate HTML + TEXT
    const html = mailGenerator.generate(email);
    const text = mailGenerator.generatePlaintext(email);

    // 🔹 Send mail
    const info = await transporter.sendMail({
      from: `"Digital Afterlife" <${process.env.EMAIL_USER}>`,
      to,
      subject: "Your OTP Code",
      text,
      html,
    });

    console.log("Email sent ✅", info.messageId);
  } catch (error) {
    console.error("OTP Email Error ❌:", error);
    throw new Error("Failed to send OTP email");
  }
};