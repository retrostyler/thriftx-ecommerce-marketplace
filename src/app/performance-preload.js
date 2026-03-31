// Performance optimizations for mobile
// This file contains preload hints and resource hints for critical assets

export const preloadCriticalAssets = () => {
  if (typeof window === 'undefined') return;

  // Preload critical fonts
  const fontPreloads = [
    '/fonts/Anton/Anton-Regular.ttf',
    '/fonts/Poppins/Poppins-Regular.ttf',
    '/fonts/Sansation/Sansation-Regular.ttf',
  ];

  fontPreloads.forEach((font) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'font';
    link.type = 'font/ttf';
    link.crossOrigin = 'anonymous';
    link.href = font;
    document.head.appendChild(link);
  });

  // Preconnect to external domains
  const preconnectDomains = [
    'https://firebasestorage.googleapis.com',
    'https://www.googletagmanager.com',
  ];

  preconnectDomains.forEach((domain) => {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = domain;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  });
};

// Defer non-critical JavaScript
export const deferNonCriticalJS = () => {
  if (typeof window === 'undefined') return;

  // Mark scripts as low priority
  const scripts = document.querySelectorAll('script[src]');
  scripts.forEach((script) => {
    if (!script.hasAttribute('async') && !script.hasAttribute('defer')) {
      script.setAttribute('defer', '');
    }
  });
};

// Optimize images on mobile
export const optimizeImagesForMobile = () => {
  if (typeof window === 'undefined') return;
  
  const isMobile = window.innerWidth < 768;
  
  if (isMobile) {
    // Add loading="lazy" to all images below the fold
    const images = document.querySelectorAll('img');
    images.forEach((img, index) => {
      if (index > 4) { // First 4 images load normally
        img.loading = 'lazy';
      }
    });
  }
};
