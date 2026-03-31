"use client";

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Star, CheckCircle } from 'lucide-react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase/config';

const CustomerReviews = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchEndX, setTouchEndX] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch real reviews from all products
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoading(true);
        const reviewsArray = [];

        // Get all products first
        const productsQuery = query(collection(db, 'products'), limit(50));
        const productsSnapshot = await getDocs(productsQuery);

        // For each product, get its reviews
        for (const productDoc of productsSnapshot.docs) {
          const reviewsRef = collection(db, 'products', productDoc.id, 'reviews');
          const reviewsQuery = query(reviewsRef, orderBy('createdAt', 'desc'), limit(10));
          const reviewsSnapshot = await getDocs(reviewsQuery);

          reviewsSnapshot.docs.forEach(reviewDoc => {
            const reviewData = reviewDoc.data();
            reviewsArray.push({
              id: reviewDoc.id,
              name: reviewData.userName || 'Anonymous',
              verified: true, // All reviews from logged-in users are considered verified
              rating: reviewData.rating || 5,
              text: reviewData.text || '',
              date: reviewData.createdAt?.toDate?.()?.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              }) || new Date().toLocaleDateString()
            });
          });
        }

        // Sort by date (newest first) and take top 20
        const sortedReviews = reviewsArray
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 20);

        setReviews(sortedReviews);
      } catch (error) {
        console.error('Error fetching reviews:', error);
        // No fallback reviews - only show real reviews
        setReviews([]);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  const getVisibleReviews = () => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth >= 1024) return 3;
      if (window.innerWidth >= 640) return 2;
      return 1;
    }
    return 3;
  };

  const [visibleReviews, setVisibleReviews] = useState(3);
  const [maxIndex, setMaxIndex] = useState(reviews.length - 3);

  useEffect(() => {
    const updateVisibleReviews = () => {
      const visible = getVisibleReviews();
      setVisibleReviews(visible);
      setMaxIndex(Math.max(0, reviews.length - visible));
      setCurrentIndex(prev => Math.min(prev, Math.max(0, reviews.length - visible)));
    };

    updateVisibleReviews();
    window.addEventListener('resize', updateVisibleReviews);
    return () => window.removeEventListener('resize', updateVisibleReviews);
  }, [reviews.length]);

  const handlePrev = () => setCurrentIndex(prev => Math.max(0, prev - 1));
  const handleNext = () => setCurrentIndex(prev => Math.min(maxIndex, prev + 1));

  const handleTouchStart = (e) => {
    setTouchEndX(0);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => setTouchEndX(e.targetTouches[0].clientX);

  const handleTouchEnd = () => {
    if (!touchStartX || !touchEndX) return;
    const distance = touchStartX - touchEndX;
    if (distance > 50 && currentIndex < maxIndex) handleNext();
    if (distance < -50 && currentIndex > 0) handlePrev();
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-black py-5 sm:py-12 lg:pt-16 sm:pb-32 lg:pb-20 px-2 sm:px-4 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <p className="border-t-2 border-neutral-300 dark:border-neutral-600 pb-10" />
          <div className="flex flex-row justify-between items-center mb-5 sm:mb-12 gap-4 sm:gap-0">
            <h2 className=" text-neutral-900 dark:text-neutral-200 text-xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold fontAnton uppercase tracking-normal sm:text-left">
              OUR HAPPY <span className='text-lime-500 dark:text-lime-400'>CUSTOMERS</span>
            </h2>
          </div>
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-lime-500"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!loading && reviews.length === 0) {
    return (
      <div className="bg-white dark:bg-black py-5 sm:py-12 lg:pt-16 sm:pb-32 lg:pb-20 px-2 sm:px-4 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <p className="border-t-2 border-neutral-300 dark:border-neutral-600 pb-10" />

          <div className="flex flex-row justify-between items-center mb-5 sm:mb-12 gap-4 sm:gap-0">
            <h2 className=" text-neutral-900 dark:text-neutral-200 text-xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold fontAnton uppercase tracking-normal sm:text-left">
              OUR HAPPY <span className='text-lime-500 dark:text-lime-400'>CUSTOMERS</span>
            </h2>
          </div>

          <div className="flex justify-center items-center py-12">
            <div className="text-center">
              <div className="text-neutral-500 dark:text-neutral-400 text-lg mb-2">
                No reviews yet
              </div>
              <p className="text-neutral-400 dark:text-neutral-500 text-sm">
                Be the first to leave a review after purchasing a product!
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-black py-5 sm:py-12 lg:pt-16 sm:pb-32 lg:pb-20 px-2 sm:px-4 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <p className="border-t-2 border-neutral-300 dark:border-neutral-600 pb-10" />
        
        <div className="flex flex-row justify-between items-center mb-5 sm:mb-12 gap-4 sm:gap-0">
          <h2 className=" text-neutral-900 dark:text-neutral-200 text-xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold fontAnton uppercase tracking-normal sm:text-left">
            OUR HAPPY <span className='text-lime-500 dark:text-lime-400'>CUSTOMERS</span>
          </h2>
          <div className="flex sm:gap-3">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className={`p-3 rounded-full transition-colors ${currentIndex === 0
                  ? 'text-neutral-400 dark:text-neutral-600 cursor-not-allowed'
                  : 'text-neutral-900 hover:bg-neutral-100 active:bg-neutral-200 dark:text-white dark:hover:bg-neutral-800 dark:active:bg-neutral-700'
                }`}
              aria-label="Previous reviews"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex >= maxIndex}
              className={`p-3 rounded-full transition-colors ${currentIndex >= maxIndex
                  ? 'text-neutral-400 dark:text-neutral-600 cursor-not-allowed'
                  : 'text-neutral-900 hover:bg-neutral-100 active:bg-neutral-200 dark:text-white dark:hover:bg-neutral-800 dark:active:bg-neutral-700'
                }`}
              aria-label="Next reviews"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>
        <div className="relative overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${currentIndex * (100 / visibleReviews)}%)` }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {reviews.map((review, idx) => (
              <div key={idx} className="w-full sm:w-1/2 lg:w-1/3 shrink-0 px-2 sm:px-3">
                <div className="bg-neutral-200 dark:bg-neutral-900 rounded-[15px] sm:rounded-[20px] p-4 sm:p-6 lg:p-7 h-auto sm:h-[180px] border border-neutral-200 dark:border-neutral-800">
                  <div className="flex gap-1 mb-3 sm:mb-4">
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 sm:w-4 sm:h-4 lg:w-5 lg:h-5 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mb-3 sm:mb-4">
                    <h3 className="text-neutral-900 dark:text-white font-semibold text-base sm:text-lg">{review.name}</h3>
                    {review.verified && (
                      <div className="w-4 h-4 sm:w-5 sm:h-5 bg-green-500 rounded-full flex items-center justify-center shrink-0">
                        <CheckCircle className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" />
                      </div>
                    )}
                  </div>
                  <p className="text-neutral-600 dark:text-neutral-400 text-sm sm:text-sm leading-relaxed">{review.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-center mt-6 sm:hidden">
          <div className="flex gap-2">
            {Array.from({ length: Math.ceil(reviews.length / visibleReviews) }).map((_, idx) => {
              const slideValue = idx * visibleReviews;
              const actualIndex = slideValue >= maxIndex ? maxIndex : slideValue;
              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(actualIndex)}
                  className={`w-2 h-2 rounded-full transition-colors ${idx === Math.floor(currentIndex / visibleReviews)
                    ? 'bg-neutral-900 dark:bg-white'
                    : 'bg-neutral-400 dark:bg-neutral-600'
                  }`}
                  aria-label={`Go to review set ${idx + 1}`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerReviews;
