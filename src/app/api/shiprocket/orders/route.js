import { requireAdmin, apiError } from '@/lib/apiSecurity';
import { getShiprocketOrders } from '@/utils/shiprocket';

export async function GET(request) {
  try { await requireAdmin(request); } catch (error) { return apiError(error); }
  try {
    const url = new URL(request.url);
    const params = Object.fromEntries(url.searchParams.entries());

    const response = await getShiprocketOrders(params);

    return Response.json({
      success: true,
      data: response.data || response
    });

  } catch (error) {
    console.error('Error fetching Shiprocket orders:', error);
    return Response.json({
      success: false,
      error: 'Failed to fetch orders'
    }, { status: 500 });
  }
}
