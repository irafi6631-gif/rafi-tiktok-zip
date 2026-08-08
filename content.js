// content.js – FIXED VERSION (Auto-Public Enhancement)
(function() {
  const url = window.location.href;
  if (url.includes('/tiktokstudio/upload') || url.includes('/upload') || url.includes('/creator-center')) {
    if (!window.__cleanUploaderInjected) {
      window.__cleanUploaderInjected = true;
      document.documentElement.setAttribute('data-tamim-ext', chrome.runtime.id);
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('inject.js');
      script.onload = () => {
        script.remove();
        document.documentElement.removeAttribute('data-tamim-ext');
      };
      (document.head || document.documentElement).appendChild(script);
    }
  }
})();
