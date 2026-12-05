import { calculateShippingRates } from '@/utils/shiprocket';
import { actorFor, apiError, ApiError, readJson, limitActor } from '@/lib/apiSecurity';
export async function POST(request) {
  try {
    const actor = await actorFor(request);
    await limitActor(actor, 'shipping_quote', 30, 60000);
    const { pickup_postcode, delivery_postcode } = await readJson(request);
    if (![pickup_postcode, delivery_postcode].every(x => typeof x === 'string' && /^[1-9][0-9]{5}$/.test(x))) throw new ApiError(400,'Invalid postal code');
    const rates = await calculateShippingRates({ pickup_postcode, delivery_postcode });
    return Response.json({ success: true, data: rates.map(r => ({ courier_name: r.courier_name, rate: Number(r.rate), estimated_delivery: r.etd || r.estimated_delivery_days, courier_id: r.courier_id })) });
  } catch (error) { return apiError(error); }
}
