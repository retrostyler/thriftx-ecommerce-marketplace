"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { LazyMotion, domAnimation, m } from "framer-motion";
import Image from "next/image";

const images = ["/LandingPageAssets/im1.webp", "/LandingPageAssets/im2.webp", "/LandingPageAssets/im4.webp", "/LandingPageAssets/im3.webp"];

const Hero = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

  // Simplified variants for mobile
  const cardVariants = {
    hidden: { opacity: 0 },
    show: (i) => ({
      opacity: 1,
      transition: { delay: isMobile ? 0 : i * 0.1, duration: 0.3 },
    }),
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: isMobile ? 0 : 0.1 },
    },
  };

  const textVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { duration: 0.3 },
    },
  };

  const buttonVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { delay: 0.2, duration: 0.3 },
    },
    hover: !isMobile ? {
      scale: 1.05,
      boxShadow: "8px 10px 0px #ff2b78",
      transition: { type: "spring", stiffness: 400 },
    } : {},
    tap: {
      scale: 0.98,
    },
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <section className="bg-white text-gray-900 dark:bg-black dark:text-white overflow-hidden py-20 md:py-2 lg:pt-7 relative">
        <div className="max-w-[1100px] mx-auto flex flex-col lg:flex-row justify-between gap-8 px-4 sm:px-6 lg:px-5 md:mb-5">

        {/* LEFT SIDE */}
        <m.div
          initial="hidden"
          animate="show"
          variants={containerVariants}
          className="w-full lg:w-1/2 "
        >
          <m.div variants={textVariants} className="fontAnton tracking-[6px] sm:text-center lg:text-left">
            <h1 className="font-extrabold leading-[0.8] select-none mb-6 lg:mb-8">
              <span className="block text-gray-900 dark:text-white text-8xl sm:text-9xl md:text-[10rem] lg:text-[10rem]">
                STREET
              </span>
              <span className="block text-[#bdf800] text-7xl sm:text-9xl md:text-[8rem] lg:text-[6rem] -mt-1 lg:-mt-2">
                STYLE
              </span>
              <span className="block text-[#ff2b78] text-8xl sm:text-9xl md:text-[10rem] lg:text-[10rem] -mt-1 lg:-mt-2">
                THRIFT
              </span>
            </h1>
          </m.div>

          <div className="mt-4 lg:-mt-4 w-full mx-auto text-sm text-left sm:text-center md:text-center lg:text-left text-gray-600 dark:text-gray-300 leading-relaxed">
            <p className="sm:max-w-md sm:mx-auto lg:mx-0  ">
              <span className="text-yellow-600 dark:text-yellow-300 text-lg">
                Mumbai's Underground Fashion Market
              </span>
              <br />
              <span className="text-gray-500 dark:text-gray-400">
                Discover unique vintage pieces, street fashion finds, and
                one of a kind thrift treasures from Mumbai's coolest sellers.
              </span>
            </p>
          </div>

          <m.div
            variants={buttonVariants}
            initial="hidden"
            animate="show"
            className="mt-6 lg:mt-4 sm:flex sm:items-center sm:justify-center lg:justify-start"
          >
            <m.div whileHover="hover" whileTap="tap">
              <Link
                href="/category"
                className="inline-flex items-center justify-center font-semibold px-6 sm:px-8 py-3 rounded-full text-sm sm:text-base relative overflow-hidden group"
                style={{
                  backgroundColor: "#bdf800",
                  color: "#000",
                  boxShadow: "5px 7px 0px #ff2b78",
                }}
              >
                <m.span className="absolute inset-0 bg-white/20 -skew-x-12 transform translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                <span className="relative z-10">EXPLORE FINDS</span>
              </Link>
            </m.div>
          </m.div>

        </m.div>

        {/* RIGHT SIDE */}
        <m.div
          initial="hidden"
          animate="show"
          variants={containerVariants}
          className="w-full lg:w-1/2"
        >
          <m.div animate="show" className="lg:flex flex-col gap-4">
            {/* First Row */}
            <div className="flex gap-4">
              {[0, 1].map((i) => (
                <m.div
                  key={i}
                  custom={i}
                  variants={cardVariants}
                  className={`bg-white text-black rounded-[20px] overflow-hidden relative ${i === 0 ? "w-[200px] md:w-[250px]" : "w-[250px] md:w-[405px]"
                    } h-[170px]`}
                  whileHover={!isMobile ? {
                    scale: 1.05,
                    y: -8,
                    rotateZ: i === 0 ? -1 : 1,
                    transition: { type: "spring", stiffness: 300 },
                  } : {}}
                >
                  <Image
                    src={images[i]}
                    alt={`Fashion ${i + 1}`}
                    fill
                    className="object-cover"
                    priority={i === 0}
                    sizes="(max-width: 640px) 200px, (max-width: 768px) 250px, 405px"
                    quality={i === 0 ? 90 : 75}
                  />
                </m.div>
              ))}
            </div>

            {/* Second Row */}
            <div className="flex gap-4 my-2">
              {[2, 3].map((i) => (
                <m.div
                  key={i}
                  custom={i}
                  variants={cardVariants}
                  className={`bg-white text-black rounded-[20px] overflow-hidden relative ${i === 2 ? "w-[250px] md:w-[405px]" : "w-[200px] md:w-[250px]"
                    } h-[170px]`}
                  whileHover={!isMobile ? {
                    scale: 1.05,
                    y: -8,
                    rotateZ: i === 2 ? -1 : 1,
                    transition: { type: "spring", stiffness: 300 },
                  } : {}}
                >
                  <Image
                    src={images[i]}
                    alt={`Fashion ${i + 1}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 200px, (max-width: 768px) 250px, 405px"
                    priority={false}
                    loading="lazy"
                    quality={70}
                  />
                </m.div>
              ))}
            </div>
          </m.div>
        </m.div>
      </div>

      {/* Floating Background Dots - Desktop only */}
      {!isMobile && (
        <>
          <m.div
            className="absolute top-20 left-5 w-2 h-2 bg-[#bdf800] rounded-full opacity-60 hidden sm:block"
            animate={{ y: [0, -20, 0], x: [0, 10, 0], opacity: [0.4, 0.9, 0.4], scale: [1, 1.2, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          <m.div
            className="absolute bottom-20 right-5 w-3 h-3 bg-[#ff2b78] rounded-full opacity-40 hidden sm:block"
            animate={{ y: [0, 15, 0], x: [0, -15, 0], opacity: [0.3, 0.8, 0.3], scale: [1, 1.3, 1] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          />
          <m.div
            className="absolute top-1/2 left-10 w-1 h-1 bg-gray-500 dark:bg-white rounded-full opacity-30 hidden sm:block"
            animate={{ y: [0, -30, 0], x: [0, 20, 0], opacity: [0.2, 0.6, 0.2] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          />
        </>
      )}
    </section>
    </LazyMotion>
  );
};

export default Hero;
