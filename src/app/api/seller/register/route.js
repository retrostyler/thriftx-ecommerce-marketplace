// Seller applications now use Firebase sign-up and an unprivileged seller_pending profile.
 // Administrators review applications and provision approved pickup locations.
export async function POST() { return Response.json({ error: 'Use the seller application form' }, { status: 410 }); }
