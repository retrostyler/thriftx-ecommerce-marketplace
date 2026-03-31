export async function checkServiceability({
  pickup_pincode,
  delivery_pincode,
  weight,
  cod,
}) {
  const token = await getShiprocketToken();

  const url = `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=${pickup_pincode}&delivery_postcode=${delivery_pincode}&weight=${weight}&cod=${cod}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return res.json();
}
