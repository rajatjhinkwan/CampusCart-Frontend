@echo off
set MONGO_URI=mongodb://localhost:27017/minorproject
set ML_PREDICT_URL=http://127.0.0.1:5001/api/upload
node my-backend/server.js
