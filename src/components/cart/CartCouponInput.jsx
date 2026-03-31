"use client";

import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Gift } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const CartCouponInput = ({ onApply, selectedCode = null }) => {
  const { currentUser } = useAuth();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  
  useEffect(() => {
    if (selectedCode) {
      setCode(selectedCode.toUpperCase());
    }
  }, [selectedCode]);

  const handleApply = async () => {
    if (!currentUser) {
      toast.error("Please login to apply coupons");
      return;
    }

    if (!code.trim()) {
      toast.error("Please enter a coupon code");
      return;
    }

    setLoading(true);

    try {
      await onApply(code.trim().toUpperCase());
      setCode("");
    } catch {
      
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-6">
      <div className="flex items-center bg-[#181818] border border-gray-700 rounded-full px-3 py-2 mb-2">
        <Gift className="w-5 h-5 text-gray-400 mr-2" />
        <input
          className="bg-transparent flex-1 outline-none text-white placeholder-gray-400 px-2"
          placeholder="Add promo code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleApply()}
          disabled={loading}
        />
        <button
          className="ml-2 bg-white text-black px-4 py-1.5 rounded-full font-semibold hover:bg-gray-200 transition disabled:opacity-60"
          onClick={handleApply}
          disabled={loading || !code.trim()}
        >
          {loading ? "..." : "Apply"}
        </button>
      </div>
    </div>
  );
};

export default CartCouponInput;