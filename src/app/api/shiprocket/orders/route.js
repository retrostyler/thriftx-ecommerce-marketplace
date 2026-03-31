import { getShiprocketOrders } from '@/utils/shiprocket';

export async function GET(request) {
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
