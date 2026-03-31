import { assignAWB } from '@/utils/shiprocket';
import { getAdminDb } from '@/lib/firebaseAdmin';

export async function POST(request) {
  try {
    const adminDb = getAdminDb();
    const body = await request.json();
    const { shipment_id, courier_id } = body;

    if (!shipment_id) {
      return Response.json(
        { error: 'shipment_id is required' },
        { status: 400 }
      );
    }

    const response = await assignAWB({ shipment_id, courier_id });

    // If successful, update Firestore with AWB details
    // Shiprocket response structure for assign awb:
    // { awb_assign_status: 1, response: { data: { awb_code: '...', courier_name: '...', order_id: ... } } }
    if (response.awb_assign_status === 1) {
      const data = response.response?.data || {};
      const awb_code = data.awb_code;
      const courier_name = data.courier_name;
      const shiprocket_order_id = data.order_id;
      
      if (shiprocket_order_id) {
        // Find order by shiprocket_order_id
        const ordersRef = adminDb.collection('orders');
        const snapshot = await ordersRef.where('shiprocket_order_id', '==', shiprocket_order_id).get();
        
        if (!snapshot.empty) {
          const orderDoc = snapshot.docs[0];
          await orderDoc.ref.update({
            awb_code: awb_code,
            courier_name: courier_name,
            shipping_status: 'awb_assigned',
            tracking_url: `https://shiprocket.co/tracking/${awb_code}`,
            updatedAt: new Date()
          });
        } else {
          console.warn('No order found with shiprocket_order_id:', shiprocket_order_id);
        }
      }
    } else {
      const errorMessage = response.response?.data?.awb_assign_error || response.message || 'AWB assignment failed';
      return Response.json({
        success: false,
        error: errorMessage,
        data: response
      }, { status: 400 });
    }

    return Response.json({
      success: response.awb_assign_status === 1,
      data: response,
      error: response.awb_assign_status !== 1 ? (response.response?.message || 'AWB assignment failed') : null
    });

  } catch (error) {
    console.error('Error assigning AWB:', error);
    return Response.json({
      success: false,
      error: error.message || 'Failed to assign courier'
    }, { status: 500 });
  }
}
