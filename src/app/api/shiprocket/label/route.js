import { generateShippingLabel } from '@/utils/shiprocket';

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

    const response = await generateShippingLabel(shipment_id);

    return Response.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Error generating shipping label:', error);
    return Response.json({
      success: false,
      error: 'Failed to generate label'
    }, { status: 500 });
  }
}
