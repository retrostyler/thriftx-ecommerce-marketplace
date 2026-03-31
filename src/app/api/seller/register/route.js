import { NextResponse } from "next/server";
import { getAdminDb, getAdminAuth } from "@/lib/firebaseAdmin";


const SHIPROCKET_BASE_URL = "https://apiv2.shiprocket.in/v1/external";

console.log("\n" + "=".repeat(60));
console.log(" SHIPROCKET ENVIRONMENT CONFIGURATION");
console.log("=".repeat(60));
console.log("Base URL:", SHIPROCKET_BASE_URL);
console.log("Email Source:", process.env.SHIPROCKET_EMAIL ? "FROM ENV" : "MISSING");
console.log("Password Source:", process.env.SHIPROCKET_PASSWORD ? "FROM ENV" : "MISSING");
console.log("Environment:", "PRODUCTION");
console.log("=".repeat(60) + "\n");


let cachedToken= null;
let tokenExpiry = 0;

async function getShiprocketToken() {
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  const res = await fetch(`${SHIPROCKET_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL,
      password: process.env.SHIPROCKET_PASSWORD,
    }),
  });

  const data = await res.json();

  if (!data.token) {
    console.error("Shiprocket auth failed:", data);
    throw new Error("Shiprocket auth failed");
  }

  cachedToken = data.token;
  tokenExpiry = Date.now() + 7 * 24 * 60 * 60 * 1000; 
  return cachedToken;
}


async function createShiprocketPickup({
  uid,
  name,
  email,
  phone,
  pickupAddress,
}) {
  console.log("\n" + "".repeat(30));
  console.log(" SHIPROCKET PICKUP CREATION STARTED");
  console.log("".repeat(30));

  console.log("Input Details:");
  console.log("  UID:", uid);
  console.log("  Name:", name);
  console.log("  Email:", email);
  console.log("  Phone:", phone);
  console.log("  Address:", JSON.stringify(pickupAddress, null, 2));

  const token = await getShiprocketToken();

  const pickupLocation = `SELLER_${uid}`;

  const payload = {
    pickup_location: pickupLocation,
    name: `${name}'s Warehouse`.substring(0, 50),
    email: email || "default@example.com",
    phone: phone || "0000000000",
    address: pickupAddress.address.substring(0, 100),
    address_2: "",
    city: pickupAddress.city,
    state: pickupAddress.state,
    country: "India",
    pin_code: pickupAddress.pincode,
  };

  console.log("\n API REQUEST:");
  console.log("URL:", `${SHIPROCKET_BASE_URL}/settings/company/addpickup`);
  console.log("Payload:", JSON.stringify(payload, null, 2));

  try {
    const startTime = Date.now();

    const res = await fetch(
      `${SHIPROCKET_BASE_URL}/settings/company/addpickup`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    const duration = Date.now() - startTime;
    const data = await res.json();

    console.log("\n API RESPONSE:");
    console.log("Duration:", duration, "ms");
    console.log("Status:", res.status, res.statusText);
    console.log("Response:", JSON.stringify(data, null, 2));

    if (!res.ok || data.success === false) {
      throw new Error(data.message || "Shiprocket pickup creation failed");
    }

    console.log("\n PICKUP CREATED SUCCESSFULLY!");
    console.log("Pickup Location:", pickupLocation);
    console.log("Created at:", new Date().toISOString());
    console.log("".repeat(30) + "\n");

    return pickupLocation;
  } catch (error) {
    console.error("\n PICKUP CREATION FAILED:");
    console.error("  Error:", error.message);
    console.error("  Stack:", error.stack);
    console.log("".repeat(30) + "\n");
    throw error;
  }
}


export async function POST(req) {
  console.log("\n" + "=".repeat(60));
  console.log(" SELLER REGISTRATION STARTED");
  console.log("=".repeat(60));
  console.log(" Timestamp:", new Date().toISOString());

  try {
    const body = await req.json();
    console.log("Request Body:", JSON.stringify(body, null, 2));

    const {
      email,
      password,
      name,
      role,
      location,
      pickupAddress,
      favoriteStyles,
      sustainabilityGoals,
      phoneNumber,
    } = body;

    if (!email || !password || !name) {
      return NextResponse.json(
        {
          success: false,
          message: "Email, password, and name are required",
        },
        { status: 400 }
      );
    }

    if (
      !pickupAddress ||
      !pickupAddress.address ||
      !pickupAddress.city ||
      !pickupAddress.state ||
      !pickupAddress.pincode
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Complete pickup address (address, city, state, pincode) is required",
        },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const adminAuth = getAdminAuth();

    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: name,
    });

    const uid = userRecord.uid;
    console.log("Firebase user created. UID:", uid);

    let shiprocketPickupLocation = null;
    let warehouseError = null;

    try {
      shiprocketPickupLocation = await createShiprocketPickup({
        uid,
        name,
        email,
        phone: phoneNumber,
        pickupAddress,
      });
    } catch (err) {
      warehouseError = err.message;
      console.error("Pickup creation failed, continuing:", err.message);
    }

    const userData = {
      uid,
      name,
      email,
      role: "seller_pending",
      location: location || "",
      pickupAddress,

      shiprocketPickupLocation,
      shiprocketPickupCreated: !!shiprocketPickupLocation,

      favoriteStyles: favoriteStyles || "", 
      sustainabilityGoals: sustainabilityGoals || "",
      createdAt: new Date(),
      provider: "email",
      warehouseError: warehouseError || null,
    };

    console.log("\n SAVING TO FIRESTORE:");
    console.log(JSON.stringify(userData, null, 2));

    await db.collection("users").doc(uid).set(userData);

    const response = {
      success: true,
      uid,
      shiprocketPickupLocation,
    };

    if (warehouseError) {
      response.warning = `Account created but shipping setup failed: ${warehouseError}`;
      response.message = "You can configure shipping later in settings";
    }

    console.log("\n REGISTRATION SUCCESSFUL!");
    console.log("Response:", JSON.stringify(response, null, 2));
    console.log("=".repeat(60) + "\n");

    return NextResponse.json(response);
  } catch (err) {
    console.error("\n SELLER REGISTRATION ERROR:");
    console.error("Error:", err.message);

    let errorMessage = err.message;
    let statusCode = 500;

    if (err.code === "auth/email-already-exists") {
      errorMessage = "Email already registered";
      statusCode = 409;
    } else if (err.code === "auth/invalid-email") {
      errorMessage = "Invalid email address";
      statusCode = 400;
    } else if (err.code === "auth/weak-password") {
      errorMessage = "Password should be at least 6 characters";
      statusCode = 400;
    }

    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
        code: err.code,
      },
      { status: statusCode }
    );
  }
}
