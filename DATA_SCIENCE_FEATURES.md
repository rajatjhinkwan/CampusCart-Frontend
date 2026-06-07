# Data Science Integration Roadmap & Feature Extraction

This document outlines the end-to-end plan for integrating Data Science capabilities into the project. It details the features extracted from the current database schema and proposes specific Machine Learning (ML) use cases.

## 1. Feature Extraction (Data Inventory)

Based on the analysis of your MongoDB models, here is the comprehensive list of raw features available for Data Science tasks.

### A. User Data (`User` Model)
*   **Demographics**: `location`, `institution` (University/Company), `role` (buyer/seller/driver).
*   **Engagement**: `profileViews`, `unreadMessages` (activity proxy), `lastLogin` (if tracked).
*   **Reputation**: `totalSales`, `isVerified`, `reviewCount` (derived).
*   **Preferences**: `wishlist` (List of Product IDs), `savedSearches` (Explicit interest), `settings` (Notification preferences).
*   **DS Potential**: User Segmentation, Churn Prediction, Personalized Recommendations.

### B. Product / E-commerce (`Product` Model)
*   **Attributes**: `title`, `description`, `category`, `condition` (New/Used), `type` (Sell/Rent).
*   **Pricing**: `price`, `rentalPrice`, `securityDeposit`, `buyBackPrice`.
*   **Visuals**: `images` (URLs - usable for Computer Vision).
*   **Social Proof**: `views`, `rating`, `reviewCount`, `reviews` (Text data).
*   **Environmental Impact**: `savedCo2Kg`, `avoidedWasteKg` (Unique sustainability metrics).
*   **DS Potential**: Price Prediction, Visual Search, Eco-Impact Analytics.

### C. Accommodation (`Room` Model)
*   **Location**: `city`, `area`, `address`.
*   **Specs**: `roomType` (Single/Double/PG), `bhk`, `furnished` (Yes/No/Semi).
*   **Amenities (Binary Features)**: `wifi`, `parkingAvailable`, `attachedBathroom`, `geyser`, `electricityIncluded`, etc.
*   **Financials**: `rent`, `securityDeposit`.
*   **DS Potential**: Rent Estimation, "Best Value" Scoring, Similarity Matching.

### D. Jobs & Internships (`Job` Model)
*   **Content**: `title`, `description`, `companyName`, `location`.
*   **Classification**: `jobType` (Internship/Part-time), `duration`.
*   **Skills**: `skillsRequired` (Array of strings - critical for matching).
*   **Compensation**: `salary` (Text field, needs NLP parsing).
*   **Popularity**: `applicantsCount`.
*   **DS Potential**: Job-Candidate Matching, Skill Trend Analysis.

### E. Transportation (`Transport` Model)
*   **Route**: `from` (City/Lat/Lng) -> `to` (City/Lat/Lng).
*   **Schedule**: `departureTime`, `frequency`, `departureDate`.
*   **Asset**: `vehicleType` (Car/Bus), `vehicleName`, `seatsAvailable`.
*   **Cost**: `price` (Per seat).
*   **DS Potential**: Route Optimization, Dynamic Pricing, Demand Forecasting.

---

## 2. Proposed Data Science Modules

Here are 4 high-impact modules you can build using the features above:

### Module 1: Smart Recommendation Engine
*   **Goal**: Show users products/rooms they are likely to buy/rent.
*   **Technique**: Content-Based Filtering.
*   **Input Features**:
    *   *User*: `wishlist`, `savedSearches`, `institution`.
    *   *Item*: `category`, `price`, `location`, `tags`.
*   **Logic**: "Since you saved 'Textbooks' and study at 'XYZ University', here are other books near you."

### Module 2: Fair Price Predictor
*   **Goal**: Suggest a price to sellers/landlords when they list an item.
*   **Technique**: Regression (Random Forest / XGBoost).
*   **Input Features**:
    *   *Product*: `category`, `condition`, `originalPrice` (if known).
    *   *Room*: `location`, `bhk`, `furnished`, `amenities` (count).
*   **Output**: "Recommended Price: ₹500 - ₹700".

### Module 3: Trust & Quality Scoring
*   **Goal**: Auto-verify listings and detect spam.
*   **Technique**: Anomaly Detection & NLP.
*   **Input Features**: `description` (length, keyword density), `price` (outliers), `seller.isVerified`.
*   **Output**: "Trust Score: 85/100".

### Module 4: Image Auto-Tagging
*   **Goal**: Automatically fill category and color when user uploads an image.
*   **Technique**: Image Classification (ResNet/MobileNet).
*   **Input**: `images` (Product/Room photos).
*   **Output**: Tags like "Laptop", "Furniture", "Blue".

---

## 3. Implementation Architecture

To add Data Science without breaking your MERN stack, use a **Microservices Architecture**.

### The Stack
1.  **Main Backend (Node.js/Express)**: Handles auth, CRUD, and business logic.
2.  **DS Microservice (Python/FastAPI)**: Handles heavy ML computations.
3.  **Database (MongoDB)**: Shared source of truth.

### Workflow Example: Price Prediction
1.  **Frontend**: User fills "Sell Item" form (Category: Electronics, Condition: Used).
2.  **Frontend**: Sends request to Node.js API: `POST /api/predict-price`.
3.  **Node.js**: Forwards data to Python API: `POST http://localhost:8000/predict`.
4.  **Python**: Loads trained model -> Predicts price -> Returns JSON.
5.  **Node.js**: Returns result to Frontend.
6.  **Frontend**: Displays "Estimated Price: ₹12,000".

## 4. How to Proceed (Step-by-Step)

1.  **Data Collection**: Your app needs data first. If it's empty, create dummy data (seed scripts) or use the `seedCategories.js` / `seedRides.js` scripts you already have.
2.  **Python Setup**:
    *   Create a folder `ds-service`.
    *   Install `fastapi`, `uvicorn`, `pandas`, `scikit-learn`.
3.  **Exploratory Data Analysis (EDA)**:
    *   Connect Python to your MongoDB.
    *   Pull data into a Pandas DataFrame.
    *   Analyze correlations (e.g., Does 'furnished' increase 'rent'?).
4.  **Model Training**:
    *   Train a simple model (e.g., Linear Regression for price).
    *   Save the model (`.pkl` file).
5.  **API Deployment**:
    *   Wrap the model in a FastAPI endpoint.
    *   Call it from your Node.js backend.

This file serves as your master plan for all Data Science activities in the project.
