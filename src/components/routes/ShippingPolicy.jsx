import React from "react";

const ShippingPolicyComponent = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-100 dark:from-[#0a0a0a] dark:to-[#1a1a1a] text-gray-800 dark:text-gray-200 transition-colors duration-300">
      
      {/* Hero Section */}
      <section className="text-center py-16 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-lime-400/10 to-lime-600/10 dark:from-lime-500/10 dark:to-lime-700/10 blur-3xl"></div>
        <div className="relative z-10">
          <h1 className="text-5xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-lime-400 to-lime-600">
            Shipping Policy
          </h1>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            We are committed to providing prompt and reliable shipping services to
            ensure a smooth shopping experience at ThriftX.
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
                text: `Welcome to ThriftX ("we", "us", or "our"). We are committed to providing
                you with a seamless shopping experience, including prompt and reliable
                shipping services. Please read our Shipping Policy carefully to understand
                how we handle the shipping of your orders.`,
              },
              {
                title: "2. Order Processing",
                text: `Upon receiving your order, we strive to process and ship it within
                1 business day, excluding weekends and public holidays. Once your order
                has been successfully processed and shipped, you will receive a
                confirmation email with your order details.`,
              },
              {
                title: "3. Delivery Timeline",
                text: `We aim to deliver your package within 3 business days from the
                date of placing your order. Upon shipment, you will receive a text
                message with the courier tracking number, allowing you to monitor
                the delivery status.`,
              },
              {
                title: "4. Estimated Delivery Time",
                text: `An estimated delivery time will be shown during checkout based on
                your location and the selected shipping method. Please note that
                delivery times are indicative and may vary due to courier delays,
                weather conditions, or public holidays.`,
              },
              {
                title: "5. Tracking Your Order",
                text: `You can track your order using the courier tracking number provided
                after shipment. You may also track your delivery via third-party
                courier services for real-time updates.`,
              },
              {
                title: "6. Shipping Charges",
                text: `Shipping charges may vary depending on the delivery destination,
                package weight, and selected shipping method. All applicable charges
                will be clearly displayed during checkout before order confirmation.`,
              },
              {
                title: "7. International Shipping",
                text: `Currently, we only offer shipping within India (Mumbai).
                International shipping services are not available at this time.`,
              },
              {
                title: "8. Contact Us",
                text: `If you have any questions or concerns regarding our Shipping Policy
                or the status of your order, our customer support team is here to help
                you every step of the way.`,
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

          {/* Contact Section */}
          <div className="text-center mt-14 space-y-3">
            <p className="text-gray-600 dark:text-gray-400">
              Phone: <span className="font-medium">+91-7977560717</span>
            </p>
            <a
              href="mailto:thriftxstartup@gmail.com"
              className="inline-block px-6 py-3 rounded-full font-medium bg-gradient-to-r from-lime-500 to-lime-600 text-white hover:from-lime-600 hover:to-lime-700 transition-all shadow-md hover:shadow-lime-400/20"
            >
              Email Support Team
            </a>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ShippingPolicyComponent;
