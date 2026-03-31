import { getShiprocketToken } from "./auth";

export async function createPickupAddress(payload) {
  const token = await getShiprocketToken();

  const res = await fetch(
    "https://apiv2.shiprocket.in/v1/external/settings/company/addpickup",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  return res.json();
}