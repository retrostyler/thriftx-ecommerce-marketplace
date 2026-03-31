export async function trackShipment(awb) {
  const token = await getShiprocketToken();

  const res = await fetch(
    `https://apiv2.shiprocket.in/v1/external/courier/track/awb/${awb}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  return res.json();
}
