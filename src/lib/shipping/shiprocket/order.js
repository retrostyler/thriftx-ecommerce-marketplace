export async function createShiprocketOrder(orderPayload) {
  const token = await getShiprocketToken();

  const res = await fetch(
    "https://apiv2.shiprocket.in/v1/external/orders/create/adhoc",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderPayload),
    }
  );

  return res.json();
}
