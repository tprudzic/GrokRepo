window.LOGOPEDIA_FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

window.isFirebaseConfigured = function () {
  var config = window.LOGOPEDIA_FIREBASE_CONFIG || {};
  var fields = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  return fields.every(function (field) {
    var value = String(config[field] || "").trim();
    return value.length > 0 && value.indexOf("YOUR_") !== 0;
  });
};
