import { schedulePickup } from '@/utils/shiprocket';

export async function POST(request) {
  try {
    const body = await request.json();
    const { shipment_id } = body;

    if (!shipment_id) {
      return Response.json(
        { error: 'shipment_id is required' },
        { status: 400 }
      );
    }

    const response = await schedulePickup(shipment_id);

    return Response.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Error scheduling pickup:', error);
    
    // Handle specific Shiprocket errors
    const errorMessage = error.message || 'Failed to schedule pickup';
    
    if (errorMessage.includes('Awb not Assigned')) {
      return Response.json({
        success: false,
        error: 'AWB not assigned. Please click "Ship Order" first to assign a courier before scheduling pickup.'
      }, { status: 400 });
    }
    
    return Response.json({
      success: false,
      error: errorMessage
    }, { status: 500 });
  }
}
