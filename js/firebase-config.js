/*
 * Firebase settings for syncing between phones.
 *
 * These values are meant to be public. They only say which Firebase project to use.
 * The list is protected by sign-in and by the rules in firestore.rules.
 * Never put a password, "service account" file or private key in this project.
 */
window.SHOP_SYNC = {
  // The name of this app's list inside Firebase. Each app needs its own.
  listId: 'amatya-shopping',

  // Everyone shares one "family" account, so the app only asks for the password.
  // example.com is reserved and cannot receive email, so nobody can take over the account with a reset link.
  // This address is public. Use a long password.
  familyEmail: 'amatya.family@example.com',

  // If you change this version, change it in sw.js too.
  sdkVersion: '13.4.0',

  config: {
    apiKey: 'AIzaSyDLg7ngEe3N-BVsbGeQmHTBlnayMhvg35o',
    authDomain: 'amatya-shopping.firebaseapp.com',
    projectId: 'amatya-shopping',
    storageBucket: 'amatya-shopping.firebasestorage.app',
    messagingSenderId: '663162579711',
    appId: '1:663162579711:web:f0242863c0c8fba6777aca'
  }
};
