/* ------------------------------------------------------------------
   Cafe ordering app - settings

   1) Leave the firebase values as they are  -> DEMO mode
      (data is kept only inside this browser, good for trying it out).
   2) Paste your Firebase web-app config below -> LIVE mode
      (orders from customer phones reach the counter screen).
------------------------------------------------------------------- */
window.CAFE_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCeaVbeFeRGNXnwCN73ujN-qm1TCh_oRz4",
    authDomain: "tea-guys.firebaseapp.com",
    projectId: "tea-guys",
    storageBucket: "tea-guys.firebasestorage.app",
    messagingSenderId: "227622838964",
    appId: "1:227622838964:web:68f48dbad1bf01346eade1"
  },

  // Used until the owner saves real values in Counter > Settings
  defaults: {
    name: "Tea Guys",
    nameUr: "ٹی گائز",
    tables: 10,
    currency: "Rs"
  },

  // Shown on the customer page and the printed QR cards
  brand: {
    tagline: "Premium Chai & Coffee",
    taglineUr: "پریمیم چائے اور کافی",
    slogan: "Fresh · Fast · Premium",
    sloganUr: "تازہ · فوری · پریمیم",
    poweredBy: "Aiza Engineers"      // shown as "Powered by ..." at the bottom of every page
  }
};
