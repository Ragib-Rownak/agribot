import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
    apiKey: "AIzaSyACjw5zaLq76DYAFySF08h-pMK6vpffpgs",
    authDomain: "agribot-7c6ef.firebaseapp.com",
    databaseURL: "https://agribot-7c6ef-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "agribot-7c6ef",
    storageBucket: "agribot-7c6ef.firebasestorage.app",
    messagingSenderId: "619907926300",
    appId: "1:619907926300:web:65aadf8b1fdd5fa2f852d9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication and get a reference to the service
const auth = getAuth(app);

// Initialize Realtime Database and get a reference to the service
const database = getDatabase(app);

export { app, auth, database };
