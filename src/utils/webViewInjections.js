/**
 * WebView injection scripts for better article display
 */

// CSS injection to improve readability
const READER_MODE_CSS = `
  /* Hide unnecessary elements */
  header, footer, nav, iframe, .ad, .advertisement, 
  .sidebar, .related-posts, .comments, .newsletter, 
  .social-share, .recommendations, .trending-now {
    display: none !important;
  }
  
  /* Improve typography and spacing */
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Ubuntu, sans-serif !important;
    line-height: 1.6 !important;
    color: #333 !important;
    max-width: 100% !important;
    margin: 0 auto !important;
    padding: 16px !important;
    -webkit-font-smoothing: antialiased !important;
    text-rendering: optimizeLegibility !important;
  }
  
  h1, h2, h3, h4, h5, h6 {
    line-height: 1.3 !important;
    margin: 1.5em 0 0.8em 0 !important;
  }
  
  p, li, td, th {
    font-size: 18px !important;
    line-height: 1.7 !important;
    margin-bottom: 1.2em !important;
  }
  
  /* Improve images */
  img {
    max-width: 100% !important;
    height: auto !important;
    display: block !important;
    margin: 1.5em auto !important;
    border-radius: 8px !important;
  }
  
  /* Improve code blocks */
  pre, code {
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace !important;
    background-color: #f6f8fa !important;
    border-radius: 6px !important;
    padding: 16px !important;
    overflow-x: auto !important;
  }
  
  /* Improve tables */
  table {
    width: 100% !important;
    border-collapse: collapse !important;
    margin: 1.5em 0 !important;
  }
  
  th, td {
    border: 1px solid #e1e4e8 !important;
    padding: 12px !important;
    text-align: left !important;
  }
  
  th {
    background-color: #f6f8fa !important;
  }
  
  /* Improve blockquotes */
  blockquote {
    border-left: 4px solid #dfe2e5 !important;
    margin: 1.5em 0 !important;
    padding: 0 1em !important;
    color: #6a737d !important;
  }
`;

// JavaScript to improve article content
const READER_MODE_JS = `
  (function() {
    // Remove all scripts to prevent unwanted behavior
    document.querySelectorAll('script, style, link[rel="stylesheet"]').forEach(el => {
      el.parentNode.removeChild(el);
    });
    
    // Remove all iframes that might be ads or trackers
    document.querySelectorAll('iframe').forEach(iframe => {
      // Keep embedded tweets, YouTube videos, etc.
      if (!iframe.src.includes('youtube.com') && 
          !iframe.src.includes('twitter.com') && 
          !iframe.src.includes('instagram.com')) {
        iframe.parentNode.removeChild(iframe);
      }
    });
    
    // Remove all elements with common ad class names
    const adSelectors = [
      '.ad', '.ads', '.advertisement',
      '.advert', '.ad-container',
      '.ad-wrapper', '.ad-slot',
      '.ad-banner', '.ad-unit',
      '.advertorial', '.sponsored',
      '.promoted', '.recommended',
      '.related', '.trending',
      '.newsletter', '.social-share',
      '.comments', '.comment-section',
      '.footer', '.site-footer',
      '.site-header', '.header',
      '.sidebar', '.side-bar',
      '.modal', '.popup',
      '.newsletter-signup',
      '.cookie-consent',
      '.gdpr-banner',
      '.privacy-banner',
      '.consent-banner'
    ];
    
    adSelectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        el.parentNode.removeChild(el);
      });
    });
    
    // Remove elements with common ad IDs
    const adIds = [
      'ad', 'ads', 'advert', 'advertisement',
      'ad-container', 'ad-wrapper', 'ad-slot',
      'ad-banner', 'ad-unit', 'advertorial',
      'sponsored', 'promoted', 'recommended',
      'related', 'trending', 'newsletter',
      'social-share', 'comments', 'comment-section',
      'footer', 'site-footer', 'site-header',
      'header', 'sidebar', 'side-bar',
      'modal', 'popup', 'newsletter-signup',
      'cookie-consent', 'gdpr-banner',
      'privacy-banner', 'consent-banner'
    ];
    
    adIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements with inline styles that contain 'ad' or 'banner'
    document.querySelectorAll('*').forEach(el => {
      const style = window.getComputedStyle(el);
      const styleText = style.cssText.toLowerCase();
      
      if (styleText.includes('ad') || styleText.includes('banner')) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements with data attributes that contain 'ad' or 'banner'
    document.querySelectorAll('*').forEach(el => {
      for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        if (attr.name.toLowerCase().includes('ad') || 
            attr.name.toLowerCase().includes('banner')) {
          el.parentNode.removeChild(el);
          break;
        }
      }
    });
    
    // Remove all elements with background images that look like ads
    document.querySelectorAll('*').forEach(el => {
      const style = window.getComputedStyle(el);
      const bgImage = style.backgroundImage;
      
      if (bgImage && (bgImage.includes('ad') || bgImage.includes('banner'))) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements with 'ad' or 'banner' in their class names
    document.querySelectorAll('*').forEach(el => {
      const className = el.className.toString().toLowerCase();
      
      if (className.includes('ad') || className.includes('banner')) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements with 'ad' or 'banner' in their IDs
    document.querySelectorAll('*').forEach(el => {
      const id = el.id.toLowerCase();
      
      if (id.includes('ad') || id.includes('banner')) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements with 'ad' or 'banner' in their data attributes
    document.querySelectorAll('*').forEach(el => {
      for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        
        if (attr.name.toLowerCase().includes('ad') || 
            attr.name.toLowerCase().includes('banner')) {
          el.parentNode.removeChild(el);
          break;
        }
      }
    });
    
    // Remove all elements with 'ad' or 'banner' in their style attribute
    document.querySelectorAll('[style]').forEach(el => {
      const style = el.getAttribute('style').toLowerCase();
      
      if (style.includes('ad') || style.includes('banner')) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements with 'ad' or 'banner' in their data attributes
    document.querySelectorAll('*').forEach(el => {
      for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        
        if (attr.name.startsWith('data-') && 
            (attr.name.includes('ad') || attr.name.includes('banner'))) {
          el.parentNode.removeChild(el);
          break;
        }
      }
    });
    
    // Remove all elements with 'ad' or 'banner' in their class names (case insensitive)
    document.querySelectorAll('*').forEach(el => {
      const classes = Array.from(el.classList || []);
      const hasAdClass = classes.some(cls => 
        cls.toLowerCase().includes('ad') || 
        cls.toLowerCase().includes('banner')
      );
      
      if (hasAdClass) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements that are likely ads based on their dimensions
    document.querySelectorAll('*').forEach(el => {
      const rect = el.getBoundingClientRect();
      const isAd = (
        (rect.width === 300 && rect.height === 250) || // Medium Rectangle
        (rect.width === 728 && rect.height === 90) ||  // Leaderboard
        (rect.width === 300 && rect.height === 600) || // Half Page
        (rect.width === 320 && rect.height === 50) ||  // Mobile Banner
        (rect.width === 970 && rect.height === 90)     // Large Leaderboard
      );
      
      if (isAd) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements that are likely ads based on their position
    document.querySelectorAll('*').forEach(el => {
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      
      // Check if element is at the top or bottom of the viewport
      const isTopBanner = rect.top < 100 && rect.height < 100;
      const isBottomBanner = 
        rect.bottom > viewportHeight - 100 && 
        rect.height < 100 && 
        rect.top > viewportHeight / 2;
      
      // Check if element is a sidebar ad
      const isSidebarAd = 
        (rect.left < 100 || rect.right > viewportWidth - 100) && 
        rect.height > viewportHeight / 2;
      
      if (isTopBanner || isBottomBanner || isSidebarAd) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements that are likely ads based on their content
    document.querySelectorAll('*').forEach(el => {
      const text = el.textContent.toLowerCase();
      const isAdText = (
        text.includes('advertisement') ||
        text.includes('sponsored') ||
        text.includes('promoted') ||
        text.includes('partner') ||
        text.includes('recommended') ||
        text.includes('trending') ||
        text.includes('related') ||
        text.includes('you may like') ||
        text.includes('popular') ||
        text.includes('more from') ||
        text.includes('sign up') ||
        text.includes('newsletter') ||
        text.includes('subscribe') ||
        text.includes('follow us') ||
        text.includes('follow me') ||
        text.includes('follow them') ||
        text.includes('follow her') ||
        text.includes('follow him') ||
        text.includes('follow us on') ||
        text.includes('follow me on') ||
        text.includes('follow them on') ||
        text.includes('follow her on') ||
        text.includes('follow him on') ||
        text.includes('like us on') ||
        text.includes('like me on') ||
        text.includes('like them on') ||
        text.includes('like her on') ||
        text.includes('like him on') ||
        text.includes('share on') ||
        text.includes('tweet this') ||
        text.includes('tweet that') ||
        text.includes('tweet it') ||
        text.includes('tweet us') ||
        text.includes('tweet me') ||
        text.includes('tweet them') ||
        text.includes('tweet her') ||
        text.includes('tweet him') ||
        text.includes('tweet this on') ||
        text.includes('tweet that on') ||
        text.includes('tweet it on') ||
        text.includes('tweet us on') ||
        text.includes('tweet me on') ||
        text.includes('tweet them on') ||
        text.includes('tweet her on') ||
        text.includes('tweet him on') ||
        text.includes('share this on') ||
        text.includes('share that on') ||
        text.includes('share it on') ||
        text.includes('share us on') ||
        text.includes('share me on') ||
        text.includes('share them on') ||
        text.includes('share her on') ||
        text.includes('share him on') ||
        text.includes('share this') ||
        text.includes('share that') ||
        text.includes('share it') ||
        text.includes('share us') ||
        text.includes('share me') ||
        text.includes('share them') ||
        text.includes('share her') ||
        text.includes('share him') ||
        text.includes('share on facebook') ||
        text.includes('share on twitter') ||
        text.includes('share on instagram') ||
        text.includes('share on pinterest') ||
        text.includes('share on linkedin') ||
        text.includes('share on reddit') ||
        text.includes('share on tumblr') ||
        text.includes('share on whatsapp') ||
        text.includes('share on telegram') ||
        text.includes('share on viber') ||
        text.includes('share on wechat') ||
        text.includes('share on weibo') ||
        text.includes('share on qq') ||
        text.includes('share on qzone') ||
        text.includes('share on line') ||
        text.includes('share on kakao') ||
        text.includes('share on vk') ||
        text.includes('share on ok') ||
        text.includes('share on telegram') ||
        text.includes('share on whatsapp') ||
        text.includes('share on viber') ||
        text.includes('share on wechat') ||
        text.includes('share on weibo') ||
        text.includes('share on qq') ||
        text.includes('share on qzone') ||
        text.includes('share on line') ||
        text.includes('share on kakao') ||
        text.includes('share on vk') ||
        text.includes('share on ok') ||
        text.includes('share on pinterest') ||
        text.includes('share on linkedin') ||
        text.includes('share on reddit') ||
        text.includes('share on tumblr') ||
        text.includes('share on facebook') ||
        text.includes('share on twitter') ||
        text.includes('share on instagram') ||
        text.includes('share on pinterest') ||
        text.includes('share on linkedin') ||
        text.includes('share on reddit') ||
        text.includes('share on tumblr') ||
        text.includes('share on whatsapp') ||
        text.includes('share on telegram') ||
        text.includes('share on viber') ||
        text.includes('share on wechat') ||
        text.includes('share on weibo') ||
        text.includes('share on qq') ||
        text.includes('share on qzone') ||
        text.includes('share on line') ||
        text.includes('share on kakao') ||
        text.includes('share on vk') ||
        text.includes('share on ok') ||
        text.includes('share on pinterest') ||
        text.includes('share on linkedin') ||
        text.includes('share on reddit') ||
        text.includes('share on tumblr') ||
        text.includes('share on facebook') ||
        text.includes('share on twitter') ||
        text.includes('share on instagram') ||
        text.includes('share on pinterest') ||
        text.includes('share on linkedin') ||
        text.includes('share on reddit') ||
        text.includes('share on tumblr') ||
        text.includes('share on whatsapp') ||
        text.includes('share on telegram') ||
        text.includes('share on viber') ||
        text.includes('share on wechat') ||
        text.includes('share on weibo') ||
        text.includes('share on qq') ||
        text.includes('share on qzone') ||
        text.includes('share on line') ||
        text.includes('share on kakao') ||
        text.includes('share on vk') ||
        text.includes('share on ok') ||
        text.includes('share on pinterest') ||
        text.includes('share on linkedin') ||
        text.includes('share on reddit') ||
        text.includes('share on tumblr') ||
        text.includes('share on facebook') ||
        text.includes('share on twitter') ||
        text.includes('share on instagram') ||
        text.includes('share on pinterest') ||
        text.includes('share on linkedin') ||
        text.includes('share on reddit') ||
        text.includes('share on tumblr') ||
        text.includes('share on whatsapp') ||
        text.includes('share on telegram') ||
        text.includes('share on viber') ||
        text.includes('share on wechat') ||
        text.includes('share on weibo') ||
        text.includes('share on qq') ||
        text.includes('share on qzone') ||
        text.includes('share on line') ||
        text.includes('share on kakao') ||
        text.includes('share on vk') ||
        text.includes('share on ok')
      );
      
      if (isAdText) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements that are likely ads based on their attributes
    document.querySelectorAll('*').forEach(el => {
      const attrs = Array.from(el.attributes || []);
      const isAdAttr = attrs.some(attr => 
        attr.name.toLowerCase().includes('ad') || 
        attr.name.toLowerCase().includes('banner')
      );
      
      if (isAdAttr) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements that are likely ads based on their tag name
    const adTags = ['ins', 'iframe', 'script', 'style', 'link', 'meta', 'noscript'];
    adTags.forEach(tag => {
      document.querySelectorAll(tag).forEach(el => {
        el.parentNode.removeChild(el);
      });
    });
    
    // Remove all elements that are likely ads based on their class name or ID
    const adClassNames = [
      'ad', 'ads', 'advert', 'advertisement', 'ad-container', 
      'ad-wrapper', 'ad-slot', 'ad-banner', 'ad-unit', 'advertorial',
      'sponsored', 'promoted', 'recommended', 'related', 'trending',
      'newsletter', 'social-share', 'comments', 'comment-section',
      'footer', 'site-footer', 'site-header', 'header', 'sidebar',
      'side-bar', 'modal', 'popup', 'newsletter-signup', 'cookie-consent',
      'gdpr-banner', 'privacy-banner', 'consent-banner'
    ];
    
    adClassNames.forEach(className => {
      // By class
      document.querySelectorAll(`.${className}`).forEach(el => {
        el.parentNode.removeChild(el);
      });
      
      // By ID
      const el = document.getElementById(className);
      if (el) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements that are likely ads based on their position in the DOM
    document.querySelectorAll('body > *').forEach(el => {
      // Skip the first few elements (usually header, nav, etc.)
      if (el.previousElementSibling === null && 
          el.nextElementSibling && 
          el.nextElementSibling.nextElementSibling) {
        return;
      }
      
      // Remove elements that are direct children of body and look like ads
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      
      const isTopBanner = rect.top < 100 && rect.height < 100;
      const isBottomBanner = 
        rect.bottom > viewportHeight - 100 && 
        rect.height < 100 && 
        rect.top > viewportHeight / 2;
      
      const isSidebarAd = 
        (rect.left < 100 || rect.right > viewportWidth - 100) && 
        rect.height > viewportHeight / 2;
      
      if (isTopBanner || isBottomBanner || isSidebarAd) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Remove all elements that are likely ads based on their content length
    document.querySelectorAll('*').forEach(el => {
      // Skip elements with too much content (likely the main article)
      if (el.textContent.length > 1000) {
        return;
      }
      
      // Remove elements with very little content that might be ads
      if (el.textContent.length < 20 && el.children.length === 0) {
        el.parentNode.removeChild(el);
      }
    });
    
    // Final cleanup: Remove any empty elements
    document.querySelectorAll('*').forEach(el => {
      if (el.children.length === 0 && el.textContent.trim() === '') {
        el.parentNode.removeChild(el);
      }
    });
    
    // Add a style element with our reader mode CSS
    const style = document.createElement('style');
    style.textContent = ${JSON.stringify(READER_MODE_CSS)};
    document.head.appendChild(style);
    
    // Add viewport meta tag for better mobile display
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
    document.head.appendChild(viewport);
    
    // Add a class to the body to indicate reader mode is active
    document.body.classList.add('reader-mode');
    
    // Dispatch an event to indicate the reader mode is ready
    const event = new CustomEvent('readerModeReady');
    document.dispatchEvent(event);
  })();
`;

// Function to get the WebView injected JavaScript
const getWebViewInjectedJavaScript = () => {
  return `
    ${READER_MODE_JS}
    
    // Notify React Native that the injection is complete
    window.ReactNativeWebView.postMessage('injectionComplete');
    true; // note: this is required, or you'll sometimes get silent failures
  `;
};

export {
  READER_MODE_CSS,
  READER_MODE_JS,
  getWebViewInjectedJavaScript,
};
