import { NextResponse } from "next/server";
import { getAdminDb, getAdminAuth } from "@/lib/firebaseAdmin";


const SHIPROCKET_BASE_URL = "https://apiv2.shiprocket.in/v1/external";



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


    if (!res.ok || data.success === false) {
      throw new Error(data.message || "Shiprocket pickup creation failed");
    }


    return pickupLocation;
  } catch (error) {
    throw error;
  }
}


export async function POST(req) {

  try {
    const body = await req.json();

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

    if (typeof email !== 'string' || email.length > 254 || typeof password !== 'string' || password.length < 8 || password.length > 128 || typeof name !== 'string' || !name.trim() || name.length > 100) {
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
      warehouseError = "Shipping setup requires review";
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


    return NextResponse.json(response);
  } catch (err) {

    let errorMessage = "Registration failed";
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
