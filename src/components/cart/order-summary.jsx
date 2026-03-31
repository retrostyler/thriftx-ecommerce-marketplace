"use client";

import { ArrowRight, X } from "lucide-react";
import { Sansation } from "next/font/google";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

const CartCouponInput = dynamic(() => import("./CartCouponInput"), {
  ssr: false,
});

const sansation = Sansation({
  weight: ["400", "700"],
  subsets: ["latin"],
});

export default function OrderSummary({
  subtotal,
  discount,
  deliveryFee,
  total,
  appliedCoupons = [],
  onApplyCoupon,
  onRemoveCoupon,
  couponDiscount = 0,
}) {
  const router = useRouter();

  const handleCheckout = () => {
  const couponCodes = uniqueCoupons.map(c => c.code).join(',');
  const query = couponCodes ? `?coupons=${encodeURIComponent(couponCodes)}` : '';
  router.push(`/checkout${query}`);
};

  const uniqueCoupons = Array.from(
    new Map(appliedCoupons.map((c) => [c.code, c])).values()
  );

  return (
    <div className={`text-white ${sansation.className}`}>
      <h2 className="text-xl font-semibold mb-6">Order Summary</h2>

      <div className="space-y-4 mb-6">
        {/* Subtotal */}
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Subtotal</span>
          <span>₹{subtotal}</span>
        </div>

        {/* Applied Coupons */}
        {uniqueCoupons.map((coupon) => {
          const discountText =
            coupon.discountType === "percent"
              ? `${coupon.discountValue}%`
              : `₹${coupon.discountValue}`;

          return (
            <div
              key={coupon.code}
              className="flex justify-between items-center text-sm"
            >
              <span className="text-gray-400">
                {coupon.code} (-{discountText})
              </span>

              <div className="flex items-center gap-2">
                <span className="text-green-500 font-semibold">Applied</span>
                <button
                  onClick={() => onRemoveCoupon(coupon.code)}
                  className="text-red-400 hover:text-red-300"
                  title="Remove coupon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Coupon savings */}
        {couponDiscount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Total Coupon Savings</span>
            <span className="text-green-500 font-semibold">
              -₹{couponDiscount}
            </span>
          </div>
        )}

        <div className="border-t border-gray-600 my-4" />

        {/* Total savings */}
        {discount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Total Savings</span>
            <span className="text-green-500 font-bold">-₹{discount}</span>
          </div>
        )}

        {/* Total */}
        <div className="flex justify-between items-center">
          <span className="font-semibold text-base">Total</span>
          <span className="font-bold text-xl">₹{total}</span>
        </div>
      </div>

      {/* Applied coupon badge */}
      {uniqueCoupons.length > 0 && (
        <div className="mb-4 p-3 rounded-lg bg-green-900/20 border border-green-700 text-green-200 text-sm">
          <span className="font-semibold">Applied Coupons: </span>
          <span>{uniqueCoupons.map((c) => c.code).join(", ")}</span>
        </div>
      )}

      {/* Coupon input */}
      <CartCouponInput onApply={onApplyCoupon} />

      <button
        className="w-full border border-gray-600 py-3 rounded-full hover:border-gray-500 transition font-medium flex items-center justify-center gap-2 mt-4"
        onClick={handleCheckout}
      >
        Go to Checkout
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
} 