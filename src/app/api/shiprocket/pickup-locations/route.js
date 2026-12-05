import { requireAdmin, apiError } from '@/lib/apiSecurity';
import { getPickupLocations } from '@/utils/shiprocket';

export async function GET(request) {
  try { await requireAdmin(request); } catch (error) { return apiError(error); }
  try {
    const pickupLocations = await getPickupLocations();


    if (pickupLocations.length > 0) {
    }

    return Response.json({
      success: true,
      data: pickupLocations,
      message: `Found ${pickupLocations.length} pickup locations`,
      test: true
    });

  } catch (error) {
    console.error('Error fetching pickup locations:', error);

    // Return empty array - don't provide fake locations that will cause errors
    return Response.json({
      success: false,
      data: [],
      message: 'Failed to fetch pickup locations from ShipRocket',
      error: error.message
    }, { status: 500 });
  }
}
