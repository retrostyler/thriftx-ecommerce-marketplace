"use client";

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { collection, getDocs, orderBy, limit, query } from 'firebase/firestore';
import { Sparkles, TrendingUp, ArrowRight } from 'lucide-react';
import { db } from '@/firebase/config';
import ProductCard from '@/components/products/ProductCard';
import Hero from '@/components/home/Hero';
import Brand from '@/components/home/Brand';

// Lazy load below-the-fold components
const CustomerReviews = dynamic(() => import('./CustomerReviews'), {
  loading: () => null,
  ssr: false,
});
const TrendingFind = dynamic(() => import('@/components/home/TrendingFind'), {
  loading: () => <div className="h-96 animate-pulse bg-gray-100" />,
});
const NewArrival = dynamic(() => import('@/components/home/NewArrival'), {
  loading: () => <div className="h-96 animate-pulse bg-gray-100" />,
});
const Details = dynamic(() => import('@/components/home/Details'), {
  loading: () => null,
  ssr: false,
});

const Home_Page = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [newProducts, setNewProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Function to fetch and calculate reviews for a product (optimized)
  const enrichProductWithReviews = async (product) => {
    try {
      const reviewsRef = collection(db, 'products', product.id, 'reviews');
      const reviewsSnap = await getDocs(reviewsRef);
      
      if (!reviewsSnap.empty) {
        const reviewsData = reviewsSnap.docs.map(doc => doc.data());
        const totalRating = reviewsData.reduce((sum, review) => sum + (review.rating || 0), 0);
        const avgRating = Math.round(totalRating / reviewsData.length);
        
        return {
          ...product,
          rating: avgRating,
          reviews: reviewsData.length
        };
      }
      
      return {
        ...product,
        rating: 0,
        reviews: 0
      };
    } catch (error) {
      console.error(`Error fetching reviews for product ${product.id}:`, error);
      return {
        ...product,
        rating: 0,
        reviews: 0
      };
    }
  };

  // Filter products helper
  const filterProducts = (product) => {
    const isApproved = product.isApproved === undefined ? true : product.isApproved === true;
    const isLive = product.isLive === undefined ? true : product.isLive === true;
    const stockValue = product.stockQuantity ?? product.stock;
    const hasStock = stockValue === undefined || stockValue === null || stockValue > 0;
    const isNotOutOfStock = stockValue !== 0;
    const isNotAccessory = !product.category?.toLowerCase().includes('accessor') && 
                           product.category?.toLowerCase() !== 'bags-accessories' &&
                           product.category?.toLowerCase() !== 'jewelry';
    
    return isApproved && isLive && hasStock && isNotOutOfStock && isNotAccessory;
  };

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      try {
        // Fetch both queries in parallel
        const [featuredSnapshot, newSnapshot] = await Promise.all([
          getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(12))),
          getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(12)))
        ]);

        if (!isMounted) return;

        let featured = featuredSnapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(filterProducts)
          .slice(0, 8);

        let newest = newSnapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(filterProducts)
          .slice(0, 8);

        // Enrich with reviews - limit concurrent requests
        const enrichBatch = async (products) => {
          const batches = [];
          const batchSize = 4;
          for (let i = 0; i < products.length; i += batchSize) {
            batches.push(products.slice(i, i + batchSize));
          }
          
          const enriched = [];
          for (const batch of batches) {
            const batchResults = await Promise.all(batch.map(p => enrichProductWithReviews(p)));
            enriched.push(...batchResults);
          }
          return enriched;
        };

        const [enrichedFeatured, enrichedNewest] = await Promise.all([
          enrichBatch(featured),
          enrichBatch(newest)
        ]);

        if (isMounted) {
          setFeaturedProducts(enrichedFeatured);
          setNewProducts(enrichedNewest);
          setLoading(false);
        }
      } catch (error) {
        console.error('Error fetching products:', error);
        if (isMounted) setLoading(false);
      }
    };
    
    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen">

      {/* Add Header component here */}
      <Hero />
      <Brand />
      
      {/* <section className="py-16 bg-black">
        <div className="max-w-6xl mx-auto px-4 md:px-2">
          <CategoryGrid />
        </div>
      </section> */}

      {/* Featured Products */}
      <TrendingFind loading={loading} featuredProducts={featuredProducts} />

      {/* New Arrivals */}
      <NewArrival loading={loading} newProducts={newProducts} />

     {/* customer review */}
      <CustomerReviews  />

      {/* Details dropdown */}
      <Details />
    </div>
  );
};

export default Home_Page;
