"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import * as SeparatorPrimitive from "@radix-ui/react-separator";
import {
  CreditCard,
  MapPin,
  User,
  CheckCircle,
  Home,
  Building,
  Briefcase,
  Users,
  Navigation,
  ChevronDown,
  Plus,
} from "lucide-react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/firebase/config";
import { Bookmark } from "lucide-react";
import Script from "next/script";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/utils/formatters";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px",
        className
      )}
      {...props}
    />
  );
}

import { validatePincode } from "../../utils/pincodeValidation";

const CheckoutComponent = () => {
  const [loading, setLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddressDropdown, setShowAddressDropdown] = useState(false);
  const [isNewAddress, setIsNewAddress] = useState(false);
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [showSoldOutModal, setShowSoldOutModal] = useState(false);
  const [soldOutMessage, setSoldOutMessage] = useState("");
  
  const { currentUser } = useAuth();
 const { 
  cartItems, 
  getCartTotal, 
  clearCart, 
  appliedCoupons, 
  setAppliedCoupons
} = useCart();

  const router = useRouter();

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm();

  useEffect(() => {
    if (!currentUser) return;

    const fetchAddresses = async () => {
      try {
        const userRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists() && userDoc.data().addresses) {
          const userAddresses = userDoc.data().addresses;
          setAddresses(userAddresses);
          
          const defaultAddress = userAddresses.find(addr => addr.isDefault);
          if (defaultAddress) {
            setSelectedAddressId(defaultAddress.id);
            setSelectedAddress(defaultAddress);
            setIsNewAddress(false);
          } else if (userAddresses.length > 0) {
            setSelectedAddressId(userAddresses[0].id);
            setSelectedAddress(userAddresses[0]);
            setIsNewAddress(false);
          } else {
            setIsNewAddress(true);
          }
        } else {
          setIsNewAddress(true);
        }
      } catch (error) {
        console.error("Error fetching addresses:", error);
        setIsNewAddress(true);
      }
    };

    fetchAddresses();
  }, [currentUser]);

  // Generate unique address ID
  const generateAddressId = () =>
    `addr_${Math.random().toString(36).slice(2, 9)}`;

  // Save new address to user profile
  const saveAddressToProfile = async (data) => {
    if (!currentUser || !saveNewAddress) return;

    try {
      const newAddress = {
        id: generateAddressId(),
        label: addressLabel,
        street: data.address,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        country: "India",
        phone: data.phone,
        instructions: "",
        isDefault: setAsDefault || addresses.length === 0,
        createdAt: new Date(),
      };

      let updatedAddresses;
      if (newAddress.isDefault) {
        updatedAddresses = [
          newAddress,
          ...addresses.map(addr => ({ ...addr, isDefault: false }))
        ];
      } else {
        updatedAddresses = [newAddress, ...addresses];
      }

      await updateDoc(doc(db, "users", currentUser.uid), {
        addresses: updatedAddresses,
        updatedAt: new Date(),
      });

      setAddresses(updatedAddresses);
      toast.success("Address saved to your profile!");
    } catch (error) {
      console.error("Error saving address:", error);
      // Don't show error to user as this is secondary to the order
    }
  };

  const setSelectedAddress = (address) => {
    if (!address) return;
    
    const nameParts = currentUser?.displayName?.split(' ') || ['', ''];
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    setValue("firstName", firstName);
    setValue("lastName", lastName);
    setValue("email", currentUser?.email || "");
    setValue("phone", address.phone || "");
    setValue("address", address.street || "");
    setValue("city", address.city || "");
    setValue("state", address.state || "");
    setValue("zipCode", address.zipCode || "");
  };


  const subtotal = getCartTotal();
  


let remainingAmount = subtotal;
let discount = 0;
const couponBreakdown = [];

appliedCoupons.forEach(coupon => {
  let couponDiscount = 0;

  if (coupon.discountType === "percent") {
    couponDiscount = Math.floor(
      remainingAmount * (coupon.discountValue / 100)
    );
  } else {
    couponDiscount = Math.min(
      remainingAmount,
      Math.floor(coupon.discountValue)
    );
  }

  if (couponDiscount > 0) {
    discount += couponDiscount;
    remainingAmount -= couponDiscount;

    couponBreakdown.push({
      code: coupon.code,
      type: coupon.discountType,
      value: coupon.discountValue,
      discount: couponDiscount,
    });
  }
});

const amountAfterDiscount = subtotal - discount;  
const mandatoryCharge = 10;  
const amountWithCharge = amountAfterDiscount + mandatoryCharge;  
const tax = Math.floor(amountWithCharge * 0.08);  
const shipping = 0;  
const total = amountWithCharge + tax + shipping;  

console.log('=== CHECKOUT CALCULATION DEBUG ===');
console.log('Subtotal:', subtotal);
console.log('Applied Coupons from Context:', appliedCoupons);
console.log('Coupon Breakdown:', couponBreakdown);
console.log('Total Discount:', discount);
console.log('Amount After Discount:', amountAfterDiscount);
console.log('Mandatory Charge:', mandatoryCharge);
console.log('Amount With Charge:', amountWithCharge);
console.log('Tax (8%):', tax);
console.log('Final Total:', total);
console.log('==================================');

  const sellerId = cartItems.length > 0 ? cartItems[0].sellerId : null;

  const handleRazorpayPayment = async (orderData, onSuccess) => {
    if (!window.Razorpay) {
      toast.error("Razorpay SDK not loaded");
      return;
    }

    const res = await fetch("/api/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
  total_amount: orderData.total,  
  subtotal: orderData.subtotal,
  tax_amount: orderData.tax,
  delivery_fee: orderData.shipping,
  receipt: orderData.orderNumber,
  notes: {
    buyerId: orderData.buyerId,
    orderNumber: orderData.orderNumber,
  },
}),

    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      toast.error("Failed to start payment. Try again.");
      return;
    }

    const { order } = json;

    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      name: "ThriftX",
      description: `Order ${orderData.orderNumber}`,
      handler: async function (response) {
        await onSuccess(response, order);
      },
      prefill: {
        name: orderData.user.name,
        email: orderData.user.email,
        contact: orderData.user.phone || "",
      },
      theme: { color: "#6366f1" },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const onError = (errors) => {
    console.error("Checkout form errors:", errors);
    if (errors.zipCode) {
      toast.error(errors.zipCode.message || "Invalid pincode");
      // If using a saved address, we might want to show the form so they can fix it
      if (!isNewAddress) {
        toast("Please edit the address or enter a new one.", { icon: "✏️" });
      }
    } else {
      toast.error("Please check the form for errors");
    }
  };

  const onSubmit = async (data) => {
    if (!currentUser) {
      toast.error("Please log in to place an order");
      router.push("/login");
      return;
    }

    setLoading(true);

    if (!sellerId) {
      toast.error("Seller information is missing.");
      setLoading(false);
      return;
    }

    try {
      const userRef = doc(db, "users", currentUser.uid);
      const userDoc = await getDoc(userRef);

      let userData = {
        name: `${data.firstName} ${data.lastName}`,
        email: data.email || currentUser.email,
        phone: data.phone || "",
      };

      if (userDoc.exists()) {
        const userInfo = userDoc.data();
        userData = {
          name:
            userInfo.name ||
            userInfo.displayName ||
            `${data.firstName} ${data.lastName}`,
          email: userInfo.email || currentUser.email,
          phone: data.phone || userInfo.phone || "",
        };
      }

      const now = new Date();
      const year = now.getFullYear().toString().slice(-2);
      const month = (now.getMonth() + 1).toString().padStart(2, "0");
      const day = now.getDate().toString().padStart(2, "0");
      const randomId = Math.random().toString(36).substring(2, 6).toUpperCase();
      const orderNumber = `ORD-${year}${month}${day}-${randomId}`;

      const orderData = {
        orderNumber,
        buyerId: currentUser.uid,
        userId: currentUser.uid,
        user: userData,
        buyerInfo: data,
        shippingAddress: {
          fullName: `${data.firstName} ${data.lastName}`,
          email: data.email,
          phone: data.phone,
          address: data.address,
          city: data.city,
          state: data.state,
          zipCode: data.zipCode,
        },
        sellerId,
        items: cartItems,
        subtotal,
        shipping,
        tax,
        total,
        status: "pending",
        appliedCoupons: appliedCoupons.map((c) => c.code),
        
      };

      await new Promise((resolve) => {
        handleRazorpayPayment(
          orderData,
          async (razorpayResponse, razorpayOrder) => {
            try {
              const verifyRes = await fetch("/api/razorpay/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: razorpayResponse.razorpay_order_id,
                  razorpay_payment_id: razorpayResponse.razorpay_payment_id,
                  razorpay_signature: razorpayResponse.razorpay_signature,
                  orderData,
                }),
              });

              const verifyJson = await verifyRes.json();

              if (!verifyRes.ok || !verifyJson.success) {
                console.error("Payment verification failed:", verifyJson);
                
                if (verifyRes.status === 409) {
                  setSoldOutMessage(verifyJson?.error || "Item just sold out. Your payment has been successful and will be refunded shortly.");
                  setShowSoldOutModal(true);
                } else {
                  toast.error(
                    verifyJson?.message ||
                    "Order setup failed. If payment succeeded, contact support."
                  );
                }
                resolve();
                return;
              }

              if (verifyJson.redirectUrl) {
                router.push(verifyJson.redirectUrl);
              }

              setAppliedCoupons([]);
              clearCart().catch(err => console.error("Error clearing cart:", err));
              
              if (isNewAddress && saveNewAddress) {
                saveAddressToProfile(orderData.buyerInfo).catch(err => console.error("Error saving address:", err));
              }

              resolve();
            } catch (err) {
              console.error("Error verifying payment:", err);
              toast.error(
                "Payment succeeded but order setup failed. Contact support."
              );
              resolve();
            }
          }
        );
      });
    } catch (error) {
      console.error("Order submission error:", error);
      toast.error("Failed to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getAddressIcon = (label) => {
    switch (label?.toLowerCase()) {
      case 'home':
        return <Home size={16} />;
      case 'work':
        return <Briefcase size={16} />;
      case 'office':
        return <Building size={16} />;
      case 'parents':
        return <Users size={16} />;
      default:
        return <Navigation size={16} />;
    }
  };

  const handleAddressSelect = (address) => {
    setSelectedAddressId(address.id);
    setSelectedAddress(address);
    setIsNewAddress(false);
    setShowAddressDropdown(false);
  };

  const handleNewAddress = () => {
    setSelectedAddressId(null);
    setIsNewAddress(true);
    setShowAddressDropdown(false);
    reset({
      firstName: currentUser?.displayName?.split(' ')[0] || "",
      lastName: currentUser?.displayName?.split(' ')[1] || "",
      email: currentUser?.email || "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: ""
    });
  };

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black flex items-center justify-center text-center p-10">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
            Your cart is empty
          </h2>
          <p className="text-gray-500 dark:text-gray-400">Add items to proceed with checkout.</p>
        </div>
      </div>
    );
  }

  const selectedAddress = addresses.find(addr => addr.id === selectedAddressId);

  return (
    <>
      {/* Sold Out Modal */}
      {showSoldOutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            {/* Header with Icon */}
            <div className="bg-gradient-to-r from-orange-500 to-red-500 p-6 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4v2m0 6v2M7.08 6.47A9 9 0 1121 12a9 9 0 01-13.92-5.53z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">Item Sold Out!</h2>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-gray-700 dark:text-gray-300 text-center mb-4">
                {soldOutMessage}
              </p>
              
              <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>What happens next?</strong> Your payment has been successfully processed. If funds were deducted, they will be automatically refunded to your account within 5-7 business days.
                </p>
              </div>

              {/* Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowSoldOutModal(false);
                    router.push("/browse");
                  }}
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold py-2.5 px-4 rounded-lg transition-all duration-200 transform hover:scale-105"
                >
                  Continue Shopping
                </button>
                <button
                  onClick={() => {
                    setShowSoldOutModal(false);
                    router.push("/orders");
                  }}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 font-semibold py-2.5 px-4 rounded-lg transition-all duration-200"
                >
                  View Orders
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 bg-gray-50 dark:bg-black px-4 sm:px-8 py-12 min-h-screen transition-colors">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-8">
          Checkout
        </h1>

        <div className="grid lg:grid-cols-[2fr_1fr] gap-8">
          {/* Checkout Form */}
          <form
            onSubmit={handleSubmit(onSubmit, onError)}
            className="bg-white dark:bg-[#0f0f0f] border-2 border-gray-300 dark:border-gray-700 rounded-3xl p-6 md:p-8 space-y-6 shadow-lg transition-colors"
          >
            {/* Address Selection */}
            <section>
              <h2 className="text-xl font-semibold flex items-center gap-2 text-gray-900 dark:text-white mb-4">
                <MapPin size={20} /> Shipping Address
              </h2>

              {/* Address Dropdown */}
              {addresses.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <label className="font-medium text-gray-900 dark:text-white">
                      Select Saved Address
                    </label>
                    <span className="text-sm text-blue-600 dark:text-blue-400 cursor-pointer hover:underline"
                      onClick={() => router.push("/profile")}>
                      Manage Addresses
                    </span>
                  </div>
                  
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowAddressDropdown(!showAddressDropdown)}
                      className="w-full flex items-center justify-between p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        {selectedAddress ? (
                          <>
                            <div className="p-2 rounded-full bg-blue-100 dark:bg-blue-900/30">
                              {getAddressIcon(selectedAddress.label)}
                            </div>
                            <div className="text-left">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-gray-900 dark:text-white">
                                  {selectedAddress.label}
                                </span>
                                {selectedAddress.isDefault && (
                                  <span className="px-2 py-1 text-xs bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-400 truncate max-w-md">
                                {selectedAddress.street}, {selectedAddress.city}, {selectedAddress.state} {selectedAddress.zipCode}
                              </p>
                              {selectedAddress.phone && (
                                <p className="text-sm text-gray-500 dark:text-gray-500">
                                  📱 {selectedAddress.phone}
                                </p>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-full bg-gray-100 dark:bg-gray-800">
                              <MapPin size={16} />
                            </div>
                            <span className="text-gray-600 dark:text-gray-400">
                              Select an address
                            </span>
                          </div>
                        )}
                      </div>
                      <ChevronDown size={20} className={`text-gray-400 transition-transform ${showAddressDropdown ? 'rotate-180' : ''}`} />
                    </button>

                    {showAddressDropdown && (
                      <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                        {addresses.map((address) => (
                          <div
                            key={address.id}
                            onClick={() => handleAddressSelect(address)}
                            className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-100 dark:border-gray-700 last:border-b-0 ${
                              selectedAddressId === address.id ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="p-2 rounded-full bg-blue-100 dark:bg-blue-900/30 mt-1">
                                {getAddressIcon(address.label)}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium text-gray-900 dark:text-white">
                                    {address.label}
                                  </span>
                                  {address.isDefault && (
                                    <span className="px-2 py-1 text-xs bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full">
                                      Default
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {address.street}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {address.city}, {address.state} {address.zipCode}
                                </p>
                                {address.phone && (
                                  <p className="text-sm text-gray-500 dark:text-gray-500">
                                    📱 {address.phone}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                        
                        {/* New Address Option */}
                        <div
                          onClick={handleNewAddress}
                          className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer border-t border-gray-100 dark:border-gray-700"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-full bg-gray-100 dark:bg-gray-700">
                              <Plus size={16} className="text-gray-600 dark:text-gray-400" />
                            </div>
                            <div>
                              <span className="font-medium text-gray-900 dark:text-white">
                                Add New Address
                              </span>
                              <p className="text-sm text-gray-500 dark:text-gray-500">
                                Enter a new shipping address
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {!isNewAddress && selectedAddress && (
                    <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <p className="text-sm text-green-800 dark:text-green-300 flex items-center gap-2">
                        <CheckCircle size={16} />
                        Using saved address: <span className="font-semibold">{selectedAddress.label}</span>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {(isNewAddress || addresses.length === 0) && (
                <>
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <label className="font-medium text-gray-900 dark:text-white">
                        Enter New Address
                      </label>
                      {addresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const defaultAddress = addresses.find(addr => addr.isDefault) || addresses[0];
                            if (defaultAddress) {
                              setSelectedAddressId(defaultAddress.id);
                              setSelectedAddress(defaultAddress);
                              setIsNewAddress(false);
                            }
                          }}
                          className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Use Saved Address
                        </button>
                      )}
                    </div>
                    
                    <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Enter a new shipping address for this order
                      </p>
                      
                      {/* Contact Info */}
                      <div className="mb-6">
                        <h3 className="text-lg font-medium flex items-center gap-2 text-gray-900 dark:text-white mb-4">
                          <User size={18} /> Contact Information
                        </h3>

                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="font-medium text-gray-900 dark:text-white">First Name *</label>
                            <input
                              {...register("firstName", { required: "First name is required" })}
                              defaultValue={currentUser?.displayName?.split(' ')[0] || ""}
                              className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                                errors.firstName ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                              }`}
                            />
                            {errors.firstName && (
                              <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>
                            )}
                          </div>
                          <div>
                            <label className="font-medium text-gray-900 dark:text-white">Last Name *</label>
                            <input
                              {...register("lastName", { required: "Last name is required" })}
                              defaultValue={currentUser?.displayName?.split(' ')[1] || ""}
                              className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                                errors.lastName ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                              }`}
                            />
                            {errors.lastName && (
                              <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>
                            )}
                          </div>
                        </div>

                        <div className="mb-4">
                          <label className="font-medium text-gray-900 dark:text-white">Email *</label>
                          <input
                            type="email"
                            {...register("email", { 
                              required: "Email is required",
                              pattern: {
                                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                message: "Invalid email address"
                              }
                            })}
                            defaultValue={currentUser?.email || ""}
                            className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                              errors.email ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                            }`}
                          />
                          {errors.email && (
                            <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                          )}
                        </div>

                        <div className="mb-4">
                          <label className="font-medium text-gray-900 dark:text-white">Phone *</label>
                          <input
                            {...register("phone", { 
                              required: "Phone number is required",
                              pattern: {
                                value: /^[0-9]{10}$/,
                                message: "Please enter a valid 10-digit phone number"
                              }
                            })}
                            className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                              errors.phone ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                            }`}
                          />
                          {errors.phone && (
                            <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
                          )}
                        </div>
                      </div>

                      {/* Address Details */}
                      <div>
                        <h3 className="text-lg font-medium flex items-center gap-2 text-gray-900 dark:text-white mb-4">
                          <MapPin size={18} /> Address Details
                        </h3>

                        <div className="mb-4">
                          <label className="font-medium text-gray-900 dark:text-white">Street Address *</label>
                          <input
                            {...register("address", { required: "Address is required" })}
                            className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                              errors.address ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                            }`}
                            placeholder="House number, street, apartment"
                          />
                          {errors.address && (
                            <p className="text-red-500 text-sm mt-1">{errors.address.message}</p>
                          )}
                        </div>

                        <div className="grid md:grid-cols-3 gap-4 mb-4">
                          <div>
                            <label className="font-medium text-gray-900 dark:text-white">City *</label>
                            <input
                              {...register("city", { required: "City is required" })}
                              className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                                errors.city ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                              }`}
                              placeholder="City"
                            />
                            {errors.city && (
                              <p className="text-red-500 text-sm mt-1">{errors.city.message}</p>
                            )}
                          </div>

                          <div>
                            <label className="font-medium text-gray-900 dark:text-white">State *</label>
                            <input
                              {...register("state", { required: "State is required" })}
                              placeholder="State"
                              className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                                errors.state ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                              }`}
                            />
                            {errors.state && (
                              <p className="text-red-500 text-sm mt-1">{errors.state.message}</p>
                            )}
                          </div>

                          <div>
                            <label className="font-medium text-gray-900 dark:text-white">ZIP Code *</label>
                            <input
                              {...register("zipCode", { 
                                required: "ZIP code is required",
                                validate: (value) => {
                                  const validation = validatePincode(value);
                                  return validation.isValid || validation.message;
                                }
                              })}
                              className={`w-full border-2 rounded-lg p-3 mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                                errors.zipCode ? "border-red-500" : "border-gray-200 dark:border-gray-700"
                              }`}
                            />
                            {errors.zipCode && (
                              <p className="text-red-500 text-sm mt-1">{errors.zipCode.message}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Save Address Option */}
                      <div className="mt-6 p-4 border-2 border-blue-200 dark:border-blue-800 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                        <div className="flex items-center gap-3 mb-4">
                          <input
                            type="checkbox"
                            id="saveAddress"
                            checked={saveNewAddress}
                            onChange={(e) => setSaveNewAddress(e.target.checked)}
                            className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <label htmlFor="saveAddress" className="flex items-center gap-2 font-medium text-gray-900 dark:text-white cursor-pointer">
                            <Bookmark size={18} className="text-blue-600 dark:text-blue-400" />
                            Save this address for future orders
                          </label>
                        </div>

                        {saveNewAddress && (
                          <div className="space-y-4 pl-8 animate-in slide-in-from-top duration-200">
                            <div>
                              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                                Address Label
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {["Home", "Work", "Office", "Parents", "Other"].map((label) => (
                                  <button
                                    key={label}
                                    type="button"
                                    onClick={() => setAddressLabel(label)}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                                      addressLabel === label
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                                    }`}
                                  >
                                    {label === "Home" && <Home size={14} />}
                                    {label === "Work" && <Briefcase size={14} />}
                                    {label === "Office" && <Building size={14} />}
                                    {label === "Parents" && <Users size={14} />}
                                    {label === "Other" && <Navigation size={14} />}
                                    {label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                id="setAsDefault"
                                checked={setAsDefault}
                                onChange={(e) => setSetAsDefault(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <label htmlFor="setAsDefault" className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                                Set as my default address
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </section>

            {!isNewAddress && selectedAddress && (
              <>
                <Separator className="bg-gray-200 dark:bg-gray-700" />
                
                {/* Show selected address preview */}
                <section>
                  <h3 className="text-lg font-medium flex items-center gap-2 text-gray-900 dark:text-white mb-4">
                    <CheckCircle size={18} className="text-green-600 dark:text-green-400" /> 
                    Selected Address
                  </h3>
                  <div className="p-4 border-2 border-green-200 dark:border-green-800 rounded-lg bg-green-50 dark:bg-green-900/20">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-full bg-green-100 dark:bg-green-900/30">
                        {getAddressIcon(selectedAddress.label)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {selectedAddress.label}
                          </span>
                          {selectedAddress.isDefault && (
                            <span className="px-2 py-1 text-xs bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-300 rounded-full">
                              Default Address
                            </span>
                          )}
                        </div>
                        <p className="text-gray-700 dark:text-gray-300">
                          {selectedAddress.street}
                        </p>
                        <p className="text-gray-700 dark:text-gray-300">
                          {selectedAddress.city}, {selectedAddress.state} {selectedAddress.zipCode}
                        </p>
                        {selectedAddress.phone && (
                          <p className="text-gray-700 dark:text-gray-300 mt-2">
                            <span className="font-medium">Phone:</span> {selectedAddress.phone}
                          </p>
                        )}
                        {selectedAddress.instructions && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                            <span className="font-medium">Delivery Note:</span> {selectedAddress.instructions}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 ${
                loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              } text-white transition`}
            >
              {loading ? (
                "Processing..."
              ) : (
                <>
                  <CheckCircle size={20} /> Place Order
                </>
              )}
            </button>
          </form>

          {/* Order Summary */}
          <div className="bg-white dark:bg-[#0f0f0f] border-2 border-gray-300 dark:border-gray-700 rounded-3xl p-6 md:p-8 h-fit sticky top-8 shadow-lg transition-colors">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Order Summary
            </h2>

            <div className="space-y-3 mb-4">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center pb-3 border-b border-gray-200 dark:border-gray-700"
                >
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white text-sm">
                      {item.productName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Qty: {item.quantity}
                    </div>
                  </div>
                  <div className="font-semibold text-green-600 dark:text-green-400 text-sm">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <Separator className="bg-gray-300 dark:bg-gray-600 my-4" />

            <div className="flex flex-col gap-3">
              <div className="flex justify-between text-gray-600 dark:text-gray-300 text-sm">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-green-600 dark:text-green-400 text-sm font-semibold">
                  <span>Discount</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}

              {discount > 0 && (
                <div className="flex justify-between text-gray-600 dark:text-gray-300 text-sm">
                  <span>After Discount</span>
                  <span>{formatPrice(amountAfterDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between text-gray-600 dark:text-gray-300 text-sm">
                <span>Delivery Fee</span>
                <span>{formatPrice(mandatoryCharge)}</span>
              </div>

            

              <div className="flex justify-between text-gray-600 dark:text-gray-300 text-sm">
                <span>Tax (8%)</span>
                <span>{formatPrice(tax)}</span>
              </div>

              {discount > 0 && (
                <>
                  <Separator className="bg-gray-200 dark:bg-gray-700" />
                  <div className="flex justify-between text-green-600 dark:text-green-400 font-semibold text-sm">
                    <span>Total Savings</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                </>
              )}
            </div>

            <Separator className="bg-gray-300 dark:bg-gray-600 my-4" />

            <div className="flex justify-between text-lg font-bold text-gray-900 dark:text-white">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>

            {appliedCoupons.length > 0 && (
              <>
                <Separator className="bg-gray-200 dark:bg-gray-700 my-4" />
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-sm text-green-800 dark:text-green-200">
                  <span className="font-semibold">Applied Coupons: </span>
                  <span>{appliedCoupons.map(c => c.code).join(", ")}</span>
                </div>
              </>
            )}

            {selectedAddress && (
              <>
                <Separator className="bg-gray-200 dark:bg-gray-700 my-4" />
                <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                  <h4 className="font-medium text-gray-900 dark:text-white text-sm mb-2 flex items-center gap-2">
                    <MapPin size={14} /> Shipping To
                  </h4>
                  <p className="text-xs text-gray-700 dark:text-gray-300">
                    {selectedAddress.label}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                    {selectedAddress.city}, {selectedAddress.state}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
    </>
  );
};

export default CheckoutComponent;