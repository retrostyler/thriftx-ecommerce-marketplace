import { createShiprocketOrder, generateShippingLabel, getPickupLocations } from '@/utils/shiprocket';
import { getAdminDb } from '@/lib/firebaseAdmin';

export async function POST(request) {
  let orderId; // Declare at function scope for catch block access
  try {
    const adminDb = getAdminDb();
    const body = await request.json();
    const requestData = body;
    orderId = requestData.orderId;
    const { orderData } = requestData;

    // Validate required fields
    if (!orderId || !orderData) {
      return Response.json(
        { error: 'orderId and orderData are required' },
        { status: 400 }
      );
    }

    const {
      orderNumber,
      shippingAddress,
      user,
      items,
      subtotal,
      shipping,
      sellerId
    } = orderData;

    // TEMPORARY: Try to get real ShipRocket locations and use first one
    // (FIXED: Now uses seller's stored location FIRST, then API fallback)
    let sellerLocation = null;

    // ------------------------ FUTURE LOGIC (NOW FIXED & ENABLED) ------------------------
    // NOW using seller's stored Shiprocket location FIRST (pickup location ID)
    if (sellerId) {
      try {
        const sellerDoc = await adminDb.collection('users').doc(sellerId).get();
        if (sellerDoc.exists) {
          const sellerData = sellerDoc.data();
          if (sellerData.shiprocketPickupLocation) {
            sellerLocation = sellerData.shiprocketPickupLocation; // This is the NUMERIC ID saved at registration
            console.log("Using seller's saved Shiprocket pickup location:", sellerLocation);
          }
        }
      } catch (error) {
        console.error('Error fetching seller data:', error);
      }
    }
    // -------------------------------------------------------------------------------

    // If seller has no saved location → fallback to API
    if (!sellerLocation) {
      try {
        const pickupLocations = await getPickupLocations();
        console.log('ShipRocket pickup locations response:', JSON.stringify(pickupLocations, null, 2));

        if (pickupLocations && pickupLocations.length > 0) {
          // FIX: Shiprocket requires the pickup_location NAME (the "pickup_location" field), not the ID
          sellerLocation = pickupLocations[0].pickup_location;
          console.log('Using first ShipRocket pickup location name:', sellerLocation);
        } else {
          // Hardcode the actual ShipRocket location name from test results
          sellerLocation = "Primary";
          console.log('No locations from API, using hardcoded fallback name:', sellerLocation);
        }

      } catch (error) {
        console.error('Error fetching ShipRocket locations:', error);
        // Hardcode the actual ShipRocket location name from test results
        sellerLocation = "Primary";
        console.log('API failed, using hardcoded location name:', sellerLocation);
      }
    }

    // Validate and prepare Shiprocket order payload
    console.log('ShipRocket API - Raw data:', { shippingAddress, items, subtotal });

    const zipCode = shippingAddress.zipCode?.toString().padStart(6, '0') || '000000';
    const validZipCode = zipCode.length >= 6 ? zipCode.substring(0, 6) : zipCode.padStart(6, '0');

    console.log('ShipRocket API - ZIP validation:', { original: shippingAddress.zipCode, processed: validZipCode });

    // Ensure all items have required fields with proper validation
    // ShipRocket utils expects: name, sku, quantity, price, discount
    const validatedItems = items.map(item => {
      const validated = {
        name: item.productName || 'Unknown Product',
        sku: item.productId || 'UNKNOWN',
        quantity: parseInt(item.quantity) || 1,
        price: parseFloat(item.price) || 0,
        discount: parseFloat(item.discount) || 0,
        tax: 0,
        hsn: 0
      };
      console.log('ShipRocket API - Item validation:', { original: item, validated });
      return validated;
    });

    const shiprocketPayload = {
      order_id: orderNumber,
      order_date: new Date().toISOString().split('T')[0], // YYYY-MM-DD format

      // FIX: pickup_location must be the NAME string (e.g., "Primary"), not the ID
      pickup_location: sellerLocation,

      comment: 'ThriftX Marketplace Order',
      billing_customer_name: shippingAddress.fullName.split(' ')[0] || 'Customer',
      billing_last_name: shippingAddress.fullName.split(' ').slice(1).join(' ') || ' ',
      billing_address: shippingAddress.address || 'Address not provided',
      billing_city: shippingAddress.city || 'City not provided',
      billing_pincode: validZipCode,
      billing_state: shippingAddress.state || 'State not provided',
      billing_country: 'India',
      billing_email: shippingAddress.email || 'email@example.com',
      billing_phone: shippingAddress.phone || '0000000000',
      shipping_customer_name: shippingAddress.fullName.split(' ')[0] || 'Customer',
      shipping_last_name: shippingAddress.fullName.split(' ').slice(1).join(' ') || ' ',
      shipping_address: shippingAddress.address || 'Address not provided',
      shipping_city: shippingAddress.city || 'City not provided',
      shipping_pincode: validZipCode,
      shipping_country: 'India',
      shipping_state: shippingAddress.state || 'State not provided',
      shipping_email: shippingAddress.email || 'email@example.com',
      shipping_phone: shippingAddress.phone || '0000000000',
      order_items: validatedItems,
      payment_method: 'Prepaid',
      sub_total: parseFloat(subtotal) || 0,
      length: 30, // Default package dimensions
      breadth: 25,
      height: 5,
      weight: 0.4
    };

    // Create order in Shiprocket
    const shiprocketResponse = await createShiprocketOrder(shiprocketPayload);
    console.log('ShipRocket API Response:', JSON.stringify(shiprocketResponse, null, 2));

    // Check if order was created successfully (has order_id and shipment_id)
    if (!shiprocketResponse || !shiprocketResponse.order_id || !shiprocketResponse.shipment_id) {
      console.error('Shiprocket order creation failed:', shiprocketResponse);
      
      // Extract more specific error info
      const errorMsg = shiprocketResponse?.message || 'Failed to create shipping order';
      const errorDetails = shiprocketResponse?.errors || shiprocketResponse;
      
      return Response.json({
        success: false,
        error: errorMsg,
        details: errorDetails
      }, { status: 400 });
    }

    // Extract shipping details from response
    const { shipment_id, awb_code, courier_name, etd, status } = shiprocketResponse;

    // Update order in Firestore with shipping details
    const orderRef = adminDb.collection('orders').doc(orderId);
    await orderRef.update({
      shiprocket_order_id: shiprocketResponse.order_id,
      shiprocket_shipment_id: shipment_id, // CRITICAL: Save shipment_id for future actions
      // Only set these if they exist (usually they don't on initial creation)
      ...(awb_code && { awb_code }),
      ...(courier_name && { courier_name }),
      shipping_status: status || 'processing',
      estimated_delivery: etd || '5-7 days',
      pickup_location: sellerLocation, // Store which location was used (ID)
      updatedAt: new Date()
    });

    return Response.json({
      success: true,
      data: {
        shiprocket_order_id: shiprocketResponse.order_id,
        shiprocket_shipment_id: shipment_id,
        awb_code: awb_code || null,
        courier_name: courier_name || null,
        pickup_location: sellerLocation,
        status: status || 'processing',
        estimated_delivery: etd || '5-7 days'
      }
    });

  } catch (error) {
    console.error('Error creating Shiprocket order:', error);
    console.error('Error details:', error.message, error.stack);

    // Mark order as shipping setup failed but don't break order flow
    try {
      if (orderId) {
        const orderRef = adminDb.collection('orders').doc(orderId);
        await orderRef.update({
          shipping_error: error.message || 'Shiprocket integration failed - manual processing required',
          shipping_status: 'manual',
          updatedAt: new Date()
        });
      }
    } catch (updateError) {
      console.error('Failed to update order with error:', updateError);
    }

    return Response.json({
      success: false,
      error: error.message || 'Shipping setup failed. Order will be manually processed.',
      details: error.toString()
    }, { status: 500 });
  }
}
