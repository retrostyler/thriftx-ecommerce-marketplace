"use client";

import React from "react";

const CancellationRefundPolicyComponent = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-100 dark:from-[#0a0a0a] dark:to-[#1a1a1a] text-gray-800 dark:text-gray-200 transition-colors duration-300">
      
      {/* Hero Section */}
      <section className="text-center py-16 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-lime-400/10 to-lime-600/10 dark:from-lime-500/10 dark:to-lime-700/10 blur-3xl"></div>
        <div className="relative z-10">
          <h1 className="text-5xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-lime-400 to-lime-600">
            Cancellation & Refund Policy
          </h1>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            We aim to make your shopping experience smooth and transparent. Please read our
            cancellation and refund policy carefully.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500 mt-3">
            Last updated: October 26, 2025
          </p>
        </div>
      </section>

      {/* Content Section */}
      <div className="max-w-5xl mx-auto px-6 pb-20">
        <div className="backdrop-blur-xl bg-white/70 dark:bg-[#101010]/70 shadow-lg rounded-2xl p-8 md:p-10 border border-gray-200 dark:border-gray-800 transition-all">
          
          <section className="space-y-10 leading-relaxed">
            {[
              {
                title: "1. Overview",
                text: `At ThriftX Clothing, we strive to provide a seamless shopping experience.
                However, we understand that you may need to cancel an order or request a refund
                under certain circumstances.`,
              },
              {
                title: "2. Cancellation Policy",
                text: `You may cancel your order within 12 hours of placing it, provided the product
                has not already been shipped. To initiate a cancellation, please contact our
                customer support team with your Order ID.`,
              },
              {
                title: "3. Refund Process",
                text: `Once your cancellation request is approved, the refund will be initiated to
                your original payment method. Refunds for credit/debit cards, net banking, or
                other electronic payment methods typically take 7–14 business days to reflect.`,
              },
              {
                title: "4. Size-Related Issues",
                text: `Refunds are not processed for size-related concerns. We strongly recommend
                reviewing size details carefully before placing an order. ThriftX reserves the
                right to make the final decision on such requests.`,
              },
              {
                title: "5. Product Condition",
                text: `Refunds are subject to the condition that the product is returned in the same
                condition as it was shipped. Any damage, wear, or alteration may result in a
                partial refund or rejection.`,
              },
              {
                title: "6. Orders Already Dispatched",
                text: `If an order has already been dispatched, you may still be eligible for a
                refund upon returning the product in its original condition, in accordance with
                our Returns Policy.`,
              },
              {
                title: "7. Legal Compliance",
                text: `All refunds are processed in compliance with applicable Indian laws and
                banking regulations.`,
              },
              {
                title: "8. Contact Support",
                text: `If you have any questions or concerns regarding cancellations or refunds,
                our support team is always here to help.`,
              },
            ].map((section, index) => (
              <div key={index} className="group">
                <h2 className="text-2xl font-semibold mb-3 text-lime-600 dark:text-lime-400 group-hover:text-lime-500 transition-colors">
                  {section.title}
                </h2>
                <p className="text-gray-700 dark:text-gray-300">
                  {section.text}
                </p>
              </div>
            ))}
          </section>

          {/* Contact Button */}
          <div className="text-center mt-14">
            <a
              href="mailto:thriftxstartup@gmail.com"
              className="inline-block px-6 py-3 rounded-full font-medium bg-gradient-to-r from-lime-500 to-lime-600 text-white hover:from-lime-600 hover:to-lime-700 transition-all shadow-md hover:shadow-lime-400/20"
            >
              Contact Support Team
            </a>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CancellationRefundPolicyComponent;