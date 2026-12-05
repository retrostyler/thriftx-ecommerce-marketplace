// Legacy raw carrier-ID mutation retired; use the authenticated order-based workflow.
export async function POST() { return Response.json({ error: 'Endpoint retired' }, { status: 410 }); }
