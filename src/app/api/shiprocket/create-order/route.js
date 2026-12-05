// Retired: shipment creation is performed only after verified payment.
export async function POST() { return Response.json({ error: 'Endpoint retired' }, { status: 410 }); }
