import '@testing-library/jest-dom';

// Browser layout APIs absent in jsdom.
if (!global.ResizeObserver) global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = function () {};
