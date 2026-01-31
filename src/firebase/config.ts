import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBQEuQtOBk6qd51mBD6u3myaoN7JzsT8Dc",
  authDomain: "liverton-shoppers.firebaseapp.com",
  databaseURL: "https://liverton-shoppers-default-rtdb.firebaseio.com",
  projectId: "liverton-shoppers",
  storageBucket: "liverton-shoppers.firebasestorage.app",
  messagingSenderId: "770294958665",
  appId: "1:770294958665:web:35862939358304c394cd98"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
