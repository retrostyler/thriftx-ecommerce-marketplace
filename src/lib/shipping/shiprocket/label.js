export async function generateAWB(shipment_id, courier_id) {
  const token = await getShiprocketToken();

  const res = await fetch(
    "https://apiv2.shiprocket.in/v1/external/courier/assign/awb",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ shipment_id, courier_id }),
    }
  );

  return res.json();
}
