// Retired: shipment creation is performed only after verified payment.
export async function GET() { return Response.json({ error: 'Endpoint retired' }, { status: 410 }); }
