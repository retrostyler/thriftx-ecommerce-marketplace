"use client";


import { authenticatedFetch } from '@/lib/authenticatedFetch';
import React, { useEffect, useState, Fragment } from 'react';
import Link from 'next/link';
import { onSnapshot } from 'firebase/firestore';
import { auth } from '@/firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { useParams } from "next/navigation";
import {
  doc,
  getDoc,
  getDocs,
  updateDoc,
  collection,
  query,
  where,
  
  
} from "firebase/firestore";
import { db } from '@/firebase/config';
import LoadingSpinner from '@/components/common/LoadingSpinner';

import { formatPrice } from '@/utils/formatters';
import { Listbox, Transition } from '@headlessui/react';
import { Check, ChevronDown, Calendar, Phone, Mail, MapPin, Truck, AlertCircle, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

const statusOptions = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

const OrderDetailsComponent = () => {
  const params = useParams();
  // If params is null/undefined (during prerender), default to an empty object {}
  const { orderId } = params || {};
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shipmentLoading, setShipmentLoading] = useState(true);
  const [shipment, setShipment] = useState(null);
  const [shipping, setShipping] = useState(null);


useEffect(() => {
  if (!orderId) return;

  const unsub = onSnapshot(
    doc(db, "shiprocket_shipments", orderId),
    (snap) => {
      if (snap.exists()) {
        setShipment(snap.data());
      }
      setShipmentLoading(false);
    }
  );

  return () => unsub();
}, [orderId]);

useEffect(() => {
  if (!orderId) return;

  const fetchOrder = async () => {
    try {
      const parentOrderId = orderId.split("-").slice(0, 3).join("-");

      const snap = await getDoc(doc(db, "orders", parentOrderId));

      if (snap.exists()) {
        setOrder(snap.data());
      }
    } catch (err) {
      console.error("Failed to fetch order:", err);
    } finally {
      setLoading(false);
    }
  };

  fetchOrder();
}, [orderId]);



const formatDate = (timestamp) => {
    if (!timestamp?.toDate) return 'N/A';
    return timestamp.toDate().toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  };

  const handleStatusChange = async (newStatus) => {
    if (!order) return;
    try {
      const parentOrderId = orderId.replace(/-[A-Z]$/, "");
      const orderRef = doc(db, "orders", parentOrderId);
      await updateDoc(orderRef, { status: newStatus, updatedAt: new Date() });
      setOrder(prev => ({ ...prev, status: newStatus }));
      toast.success('Order status updated!');
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status.');
    }
  };

  // Handle shipment cancellation
  const handleShipmentCancellation = async (reason = 'Seller initiated cancellation') => {
    if (!confirm('Are you sure you want to cancel this shipment? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await authenticatedFetch('/api/shiprocket/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId,
          reason
        })
      });

      const result = await response.json();

      if (result.success) {
        const orderRef = doc(db, 'orders', orderId.replace(/-[A-Z]$/, ''));
        const orderSnap = await getDoc(orderRef);
        if (orderSnap.exists()) {
          setOrder(orderSnap.data());
        }
        toast.success('Shipment cancellation requested');
      } else {
        toast.error(result.error || 'Failed to cancel shipment');
      }
    } catch (error) {
      console.error('Error cancelling shipment:', error);
      toast.error('Failed to cancel shipment');
    }
  };

 const handleDownloadLabel = async () => {
  try {
    toast.loading("Preparing shipping label...");

    const res = await authenticatedFetch("/api/shiprocket/get-label", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });

    const data = await res.json();
    toast.dismiss();

    if (!data.success) {
      throw new Error(data.error);
    }

    window.open(data.labelUrl, "_blank");
  } catch (err) {
    toast.dismiss();
    toast.error(err.message || "Label not ready yet");
  }
};


  const orderStatus = order?.status ?? "processing";

  if (loading) return <LoadingSpinner text="Loading order..." />;
  if (!order) return <p className="text-center text-gray-500 mt-8">Order not found</p>;

 return (
  <div className="min-h-screen bg-gray-50 py-8">
    <div className="max-w-4xl mx-auto px-4">
      <Link href="/seller/orders" className="text-blue-600 mb-4 inline-block">
        &larr; Back to Orders
      </Link>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold mb-4">
          Order #{orderId.slice(-8)}
        </h1>

        <div className="flex flex-col md:flex-row md:justify-between gap-6">
          {/* Order Info & Items */}
          <div className="flex-1">
            <p className="text-gray-700 mb-4">
              <strong>Total:</strong> {formatPrice(order.total)}
            </p>

            <h2 className="text-xl font-semibold mb-2">Items</h2>
            <ul className="space-y-3 border-t border-gray-200 pt-3">
              {order.items
                .filter(item => item.sellerId === auth.currentUser.uid)
                .map((item, idx) => (
                  <li key={idx} className="flex gap-4 items-center">
                    {item.productImage && (
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-20 h-20 object-cover rounded-lg border"
                      />
                    )}
                    <div>
                      <p className="font-semibold">{item.productName}</p>
                      <p className="text-gray-500">
                        {item.quantity} × {formatPrice(item.price)}
                      </p>
                    </div>
                  </li>
                ))}
            </ul>
          </div>

          {/* Shipping Section */}
          <div className="space-y-6 w-full md:w-[45%]">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Truck size={20} />
              Shipping Information
            </h2>

            {shipmentLoading && (
              <p className="text-sm text-gray-500">
                Loading shipping details…
              </p>
            )}

            {/* Pickup scheduled but label not generated */}
            {!shipmentLoading &&
              shipment?.awb && !shipment?.labelUrl
                        && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-md px-4 py-3">
                    <Truck size={16} />
                    Pickup scheduled. Label not generated yet.
                  </div>

                  <button
                    onClick={async () => {
                      try {
                        toast.loading("Fetching label…");

                        const res = await authenticatedFetch("/api/shiprocket/get-label", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ orderId }),
                        });

                        const data = await res.json();
                        toast.dismiss();

                        if (!data.success || !data.labelUrl) {
                          throw new Error(data.error || "Label not ready yet");
                        }

                        window.open(data.labelUrl, "_blank");
                        toast.success("Label opened");
                      } catch (err) {
                        toast.dismiss();
                        toast.error(err.message || "Try again later");
                      }
                    }}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Generate & Download Label
                  </button>
                </div>
              )}

            {/* Label generated */}
            {shipment?.labelUrl && (
              <div className="border border-gray-200 rounded-lg bg-white shadow-sm">
                <div className="px-4 py-3 border-b bg-gray-50">
                  <p className="text-sm font-medium text-gray-700">
                    Shipment Documents
                  </p>
                </div>

                <div className="p-4 space-y-3">
                  <a
                    href={shipment.labelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block px-4 py-2 bg-green-600 text-white rounded"
                  >
                    Download Shipping Label
                  </a>

                  {shipment.invoiceUrl && (
                    <a
                      href={shipment.invoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block px-4 py-2 bg-blue-600 text-white rounded"
                    >
                      Download Invoice
                    </a>
                  )}

                  {shipment.manifestUrl && (
                    <a
                      href={shipment.manifestUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block px-4 py-2 bg-purple-600 text-white rounded"
                    >
                      Download Manifest
                    </a>
                  )}
                </div>
              </div>
            )}

           {!shipmentLoading && !shipment?.awb && (
  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center text-gray-500">
    <Truck size={24} className="mx-auto mb-2 opacity-50" />
    AWB not generated yet.
  </div>
)}

          </div>
        </div>
      </div>
    </div>
  </div>
);
}

export default OrderDetailsComponent;