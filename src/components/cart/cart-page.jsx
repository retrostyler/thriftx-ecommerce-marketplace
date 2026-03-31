"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";

import CartItem from "./cart-item";
import OrderSummary from "./order-summary";
import { ShoppingBag } from "lucide-react";

import {
  subscribeToCart,
  updateCartQuantity,
  removeCartItem,
} from "../../../lib/cartService";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function CartPage() {
  const router = useRouter();
  const { currentUser } = useAuth();
  const {
    appliedCoupons,
    addCoupon,
    removeCoupon,
  } = useCart();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  /* ───────── Auth Guard ───────── */
  useEffect(() => {
    if (currentUser === null) {
      router.push("/login");
    }
  }, [currentUser, router]);

  /* ───────── Cart Subscription ───────── */
  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = subscribeToCart(currentUser.uid, (cartItems) => {
      setItems(cartItems);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  /* ───────── Cart Actions ───────── */
  const handleQuantityChange = async (id, quantity) => {
    if (!currentUser) return;

    if (quantity <= 0) {
      await removeCartItem(currentUser.uid, id);
    } else {
      await updateCartQuantity(currentUser.uid, id, Number(quantity));
    }
  };

  const handleRemove = async (id) => {
    if (!currentUser) return;
    await removeCartItem(currentUser.uid, id);
  };

  /* ───────── Price Calculations ───────── */
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );

  let remainingAmount = subtotal;
  let totalCouponDiscount = 0;

  appliedCoupons.forEach((coupon) => {
    if (!coupon || remainingAmount <= 0) return;

    let couponDiscount = 0;

    if (coupon.discountType === "percent") {
      couponDiscount = Math.floor(
        remainingAmount * (coupon.discountValue / 100)
      );
    } else if (
      coupon.discountType === "flat" ||
      coupon.discountType === "amount"
    ) {
      couponDiscount = Math.min(
        remainingAmount,
        Math.floor(coupon.discountValue)
      );
    }

    totalCouponDiscount += couponDiscount;
    remainingAmount -= couponDiscount;
  });

  const discount = totalCouponDiscount;
  const deliveryFee = 0; // Cart never adds delivery
  const total = Math.max(0, subtotal - discount);

  /* ───────── UI ───────── */
  return (
    <main className="flex-1 bg-gray-50 dark:bg-background px-4 sm:px-8 py-12 min-h-screen transition-colors">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-bold text-foreground">Your Cart</h1>
          {items.length > 0 && (
            <Badge variant="secondary" className="text-sm">
              {items.length} item{items.length > 1 && "s"}
            </Badge>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent className="flex flex-col items-center gap-4">
              <ShoppingBag className="w-12 h-12 text-gray-400" />
              <h3 className="text-xl font-semibold">Your cart is empty</h3>
              <p className="text-gray-500">Add items to start shopping.</p>
              <Button
                className="mt-4"
                onClick={() => (window.location.href = "/search")}
              >
                Go Shopping
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-[2fr_1fr] gap-8">
            {/* Cart Items */}
            <Card>
              <CardHeader>
                <CardTitle>Items in your Cart</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {items.map((item, index) => (
                  <React.Fragment key={item.id}>
                    <CartItem
                      item={item}
                      onUpdateQuantity={(qty) =>
                        handleQuantityChange(item.id, qty)
                      }
                      onRemove={() => handleRemove(item.id)}
                    />
                    {index < items.length - 1 && <Separator />}
                  </React.Fragment>
                ))}
              </CardContent>
            </Card>

            {/* Order Summary */}
            <Card className="h-fit sticky top-8">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <Separator />
              <CardContent className="pt-6">
                <OrderSummary
                  subtotal={subtotal}
                  discount={discount}
                  deliveryFee={deliveryFee}
                  total={total}
                  appliedCoupons={appliedCoupons}
                  onApplyCoupon={addCoupon}
                  onRemoveCoupon={removeCoupon}
                  couponDiscount={totalCouponDiscount}
                />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </main>
  );
}