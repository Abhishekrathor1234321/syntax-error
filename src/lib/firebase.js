import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "AIzaSyAm4wNOb7ec_GAljU70L6W6nktZVfAXqd4",
  authDomain: "syntax-error-6f27a.firebaseapp.com",
  projectId: "syntax-error-6f27a",
  messagingSenderId: "820651134978",
  appId: "1:820651134978:web:ee42b9abbe67312485d71b",
};

// Firebase > Project settings > Cloud Messaging > Web Push certificates se
export const VAPID_KEY = "BGuOrfmgh8-kVloF0wV7h8BVroBVLGsQ6jO5-dKEXUM35ejR7sW6sbcbsMVJgN3AL-yK4qG89AUG3KtHPQfCGPY";

export const app = initializeApp(firebaseConfig, "openings");