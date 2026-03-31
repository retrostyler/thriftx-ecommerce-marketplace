"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "@/firebase/config";
import { useAuth } from "./AuthContext";
import toast from "react-hot-toast";


const defaultCartContextValue = {
  cartItems: [],
  loading: false,
  addToCart: () => Promise.resolve(),
  removeFromCart: () => Promise.resolve(),
  updateQuantity: () => Promise.resolve(),
  clearCart: () => Promise.resolve(),
  getCartTotal: () => 0,
  getItemCount: () => 0,
  appliedCoupons: [],
  setAppliedCoupons: () => {},
  addCoupon: () => {},
  removeCoupon: () => {},
};

const CartContext = createContext(defaultCartContextValue);

export const useCart = () => useContext(CartContext);


export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [appliedCoupons, setAppliedCoupons] = useState([]);
  const { currentUser } = useAuth();

 
  useEffect(() => {
    if (!currentUser) {
      setCartItems([]);
      setAppliedCoupons([]);
      return;
    }

    

    const cartRef = collection(db, "carts", currentUser.uid, "items");
    const unsubscribe = onSnapshot(cartRef, (snapshot) => {
      const items = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setCartItems(items);
    });

    return unsubscribe;
  }, [currentUser]);

  const removeCoupon = (couponCode) => {
  setAppliedCoupons((prev) =>
    prev.filter((c) => c.code !== couponCode)
  );
  toast.success(`Coupon ${couponCode} removed`);
};


 
  const addCoupon = async (couponCode) => {
  try {
    const res = await fetch("/api/apply-coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        couponCode,
        userId: currentUser.uid,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      toast.error(data.error);
      return;
    }

    setAppliedCoupons((prev) => [...prev, data.coupon]);
    toast.success(`Coupon ${couponCode} applied`);
  } catch {
    toast.error("Failed to apply coupon");
  }
};


useEffect(() => {
  if (!currentUser) return;

  const autoApplyFirstOrder = async () => {
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) return;

      if (!userSnap.data().firstOrderEligible) return;

      
      const res = await fetch("/api/apply-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode: "FIRSTORDER",
          userId: currentUser.uid,
        }),
      });

      if (!res.ok) return;

      const data = await res.json();

      setAppliedCoupons((prev) => {
        if (prev.some((c) => c.code === "FIRSTORDER")) return prev;
        return [...prev, data.coupon];
      });

     
      await updateDoc(userRef, {
        firstOrderEligible: false,
      });
    } catch (err) {
      console.error("Auto apply FIRSTORDER failed:", err);
    }
  };

  autoApplyFirstOrder();
}, [currentUser]);



  const addToCart = async (
    product,
    quantity = 1,
    color = null,
    productSize = null
  ) => {
    if (!currentUser) {
      toast.error("Please login to add items to cart");
      return;
    }

    if (typeof product?.stock === "number" && product.stock <= 0) {
      toast.error("Product is out of stock");
      return;
    }

    setLoading(true);
    try {
      const existingItem = cartItems.find(
        (item) =>
          item.productId === product.id &&
          (color == null || item.color === color) &&
          (productSize == null || item.productSize === productSize)
      );

      if (existingItem) {
        await updateDoc(
          doc(db, "carts", currentUser.uid, "items", existingItem.id),
          { quantity: existingItem.quantity + quantity }
        );
      } else {
        await addDoc(
          collection(db, "carts", currentUser.uid, "items"),
          {
            productId: product.id,
            productName: product.productName || product.name,
            productImage: product.images?.[0] || product.productImage,
            price: product.price,
            sellerId: product.sellerId,
            quantity,
            color,
            productSize,
            addedAt: new Date(),
          }
        );
      }

      toast.success("Item added to cart");
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error("Failed to add item to cart");
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (itemId) => {
    setLoading(true);
    try {
      await deleteDoc(
        doc(db, "carts", currentUser.uid, "items", itemId)
      );
      toast.success("Item removed from cart");
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Failed to remove item");
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      await removeFromCart(itemId);
      return;
    }

    setLoading(true);
    try {
      await updateDoc(
        doc(db, "carts", currentUser.uid, "items", itemId),
        { quantity: newQuantity }
      );
    } catch (error) {
      console.error("Error updating quantity:", error);
      toast.error("Failed to update quantity");
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async () => {
    setLoading(true);
    try {
      await Promise.all(
        cartItems.map((item) =>
          deleteDoc(
            doc(db, "carts", currentUser.uid, "items", item.id)
          )
        )
      );
      setAppliedCoupons([]);
    } catch (error) {
      console.error("Error clearing cart:", error);
      toast.error("Failed to clear cart");
    } finally {
      setLoading(false);
    }
  };


  const getCartTotal = () =>
    cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );

  const getItemCount = () =>
    cartItems.reduce((total, item) => total + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getCartTotal,
        getItemCount,
        appliedCoupons,
        setAppliedCoupons,
        addCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
  