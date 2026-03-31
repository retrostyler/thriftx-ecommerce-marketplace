import Home_Page from '@/components/home/Home_Page'
import React from 'react'

export const metadata = {
  title: 'ThriftX - Sustainable Fashion Marketplace',
  description: 'Mumbai\'s Underground Fashion Market - Discover unique vintage pieces, street fashion finds, and one of a kind thrift treasures.',
};

const HomePage = () => {
  return (
    <>
      <link rel="preload" href="/LandingPageAssets/im1.webp" as="image" fetchpriority="high" />
      <Home_Page />
    </>
  )
}

export default HomePage
