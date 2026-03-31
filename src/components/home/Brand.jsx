"use client";
import Link from "next/link";
import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  SiNike,
  SiAdidas,
  SiZara,
  SiPuma,
  SiUnderarmour,
  SiReebok,
  SiUniqlo,
} from "react-icons/si";
import { ArrowRight } from "lucide-react";

const Brand = () => {
  const brands = [
    { icon: <SiNike />, name: "Nike", link: "/search?category=nike" },
    { icon: <SiAdidas />, name: "Adidas", link: "/search?category=adidas" },
    { icon: <SiZara />, name: "Zara", link: "/search?category=zara" },
    { icon: <SiPuma />, name: "Puma", link: "/search?category=puma" },
    { icon: <SiUnderarmour />, name: "Under Armour", link: "/search?category=under-armour" },
    { icon: <SiReebok />, name: "Reebok", link: "/search?category=reebok" },
    { icon: <SiUniqlo />, name: "Uniqlo", link: "/search?category=uniqlo" },
  ];

  const doubledBrands = [...brands, ...brands];
  const containerRef = useRef(null);
  const isPaused = useRef(false);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollStart = useRef(0);

  /* ---------- AUTO SCROLL ---------- */
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isPaused.current && containerRef.current) {
        containerRef.current.scrollLeft += 1;
        if (
          containerRef.current.scrollLeft >=
          containerRef.current.scrollWidth / 2
        ) {
          containerRef.current.scrollLeft = 0;
        }
      }
    }, 16); // ~60fps

    return () => clearInterval(interval);
  }, []);

  /* ---------- DRAG HANDLERS ---------- */
  const onMouseDown = (e) => {
    isDragging.current = true;
    isPaused.current = true;
    startX.current = e.pageX;
    scrollStart.current = containerRef.current.scrollLeft;
  };

  const onMouseMove = (e) => {
    if (!isDragging.current) return;
    const dx = e.pageX - startX.current;
    containerRef.current.scrollLeft = scrollStart.current - dx;
  };

  const onMouseUp = () => {
    isDragging.current = false;
    isPaused.current = false;
  };

  /* ---------- ARROW CLICK ---------- */
  const scrollNext = () => {
    containerRef.current.scrollBy({
      left: 300,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative w-full bg-neutral-300 dark:bg-neutral-950 py-6 overflow-hidden border-y-2 border-black dark:border-white">

      {/* Arrow Button */}
      <motion.button
        onClick={scrollNext}
        className="absolute right-6 top-1/2 -translate-y-1/2 z-10 bg-gray-200 dark:bg-lime-600 p-3 rounded-full shadow-md"
        whileHover={{
          scale: 1.2,
          boxShadow: "0 0 20px #84cc16",
        }}
      >
        <ArrowRight size={28} className="text-black" />
      </motion.button>

      {/* Scroll Container */}
      <div
        ref={containerRef}
        className="flex overflow-x-scroll whitespace-nowrap scrollbar-hide cursor-grab"
        onMouseEnter={() => (isPaused.current = true)}
        onMouseLeave={() => (isPaused.current = false)}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
      >
        {doubledBrands.map((brand, index) => (
          <motion.div
            key={index}
            whileHover={{
              scale: 1.25,
              color: "#84cc16",
              textShadow: "0 0 10px #84cc16",
            }}
            className="mx-16 flex flex-col items-center text-black dark:text-white text-5xl sm:text-6xl select-none"
          >
            <Link href={brand.link}>
              {brand.icon}
              <span className="text-lg mt-2 block text-center">
                {brand.name}
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Brand;