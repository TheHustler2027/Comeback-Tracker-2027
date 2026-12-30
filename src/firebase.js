
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBtIDAg__87SNbMwbb4AVJHD6ZAXy3cJkM",
  authDomain: "comeback-tracker-2027.firebaseapp.com",
  projectId: "comeback-tracker-2027",
  storageBucket: "comeback-tracker-2027.firebasestorage.app",
  messagingSenderId: "159371370559",
  appId: "1:159371370559:web:5e5e79ed1414aaefb5d88a"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
