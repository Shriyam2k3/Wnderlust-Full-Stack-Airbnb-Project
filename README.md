🌍 Wanderlust — Full Stack Airbnb Clone
A full-stack web application inspired by Airbnb that allows users to explore, list, and review travel accommodations. Built with Node.js, Express, MongoDB, and EJS.
🔗 Live Demo: https://wnderlust-full-stack-airbnb-project.onrender.com

✨ Features

🏠 Browse Listings — Explore travel accommodations with images, descriptions, and pricing
➕ Create & Manage Listings — Authenticated users can add, edit, and delete their own listings
⭐ Reviews & Ratings — Users can leave reviews on listings they've visited
🔐 User Authentication — Secure sign-up, login, and logout using Passport.js

☁️ Image Uploads — Upload listing images via Cloudinary
🛡️ Authorization — Only listing/review owners can edit or delete their content
📱 Responsive Design — Mobile-friendly UI built with Bootstrap


🛠️ Tech Stack
LayerTechnologyFrontendEJS, HTML5, CSS3, Bootstrap 5BackendNode.js, Express.jsDatabaseMongoDB, MongooseAuthPassport.js (Local Strategy)Image  GL JSValidationJoiSessionsexpress-session + connect-mongoDeploymentRender (backend), MongoDB Atlas

📁 Project Structure
wanderlust/
├── controllers/         # Route handler logic
│   ├── listings.js
│   ├── reviews.js
│   └── users.js
├── models/              # Mongoose schemas
│   ├── listing.js
│   ├── review.js
│   └── user.js
├── routes/              # Express routers
│   ├── listing.js
│   ├── review.js
│   └── user.js
├── views/               # EJS templates
│   ├── layouts/
│   ├── listings/
│   ├── users/
│   └── partials/
├── public/              # Static assets (CSS, JS, images)
├── utils/               # Helper utilities (ExpressError, wrapAsync)
├── middleware.js         # Custom middleware (isLoggedIn, isOwner, etc.)
├── cloudConfig.js        # Cloudinary configuration
├── schema.js             # Joi validation schemas
├── app.js                # Main Express application
└── .env                  # Environment variables (not committed)

🚀 Getting Started
Prerequisites

Node.js v18+
MongoDB (MongoDB Atlas)
Cloudinary account

Installation

Clone the repository

bashgit clone https://github.com/your-username/wanderlust.git
cd wanderlust

Install dependencies

bashnpm install

Set up environment variables

Create a .env file in the root directory:
envATLASDB_URL=your_mongodb_atlas_connection_string
SECRET=your_session_secret_key

CLOUD_NAME=your_cloudinary_cloud_name
CLOUD_API_KEY=your_cloudinary_api_key
CLOUD_API_SECRET=your_cloudinary_api_secret

MAP_TOKEN=your_mapbox_access_token

Seed the database (optional)

bashnode init/index.js

Start the development server

bashnode app.js
Visit http://localhost:8080 in your browser.

🌐 Environment Variables
VariableDescriptionATLASDB_URLMongoDB Atlas connection stringSECRETSession secret keyCLOUD_NAMECloudinary cloud nameCLOUD_API_KEYCloudinary API keyCLOUD_API_SECRETCloudinary API secretMAP_TOKENMapbox public access token

🔑 Key Functionalities
Authentication & Authorization

Users register and log in with a username and password
Sessions are managed with express-session and stored in MongoDB
Protected routes redirect unauthenticated users to the login page
Listing/review ownership is verified before allowing edits or deletions

Listings

Full CRUD (Create, Read, Update, Delete) for listings
Images stored on Cloudinary via Multer middleware
Geocoding with Mapbox to display listing location on a map

Reviews

Users can add star ratings and comments to listings
Reviews are linked to both the listing and the author
Authors can delete their own reviews

Error Handling

Custom ExpressError class for structured HTTP errors
wrapAsync utility to forward async errors to Express error handler
Custom 404 and global error pages


📦 Dependencies
json{
  "express": "^4.x",
  "mongoose": "^7.x",
  "passport": "^0.6.x",
  "passport-local": "^1.x",
  "passport-local-mongoose": "^8.x",
  "ejs": "^3.x",
  "ejs-mate": "^4.x",
  "multer": "^1.x",
  "multer-storage-cloudinary": "^4.x",
  "cloudinary": "^1.x",
  "connect-flash": "^0.1.x",
  "express-session": "^1.x",
  "connect-mongo": "^5.x",
  "joi": "^17.x",
  "method-override": "^3.x",
  "dotenv": "^16.x"
}

🧪 Future Improvements

 Add booking/reservation system
 Implement search and filters (location, price range, category)
 Add user profile pages
 Wishlist / saved listings feature
 Email verification on signup


🤝 Contributing
Contributions are welcome! Please follow these steps:

Fork the repository
Create a new branch: git checkout -b feature/your-feature-name
Commit your changes: git commit -m "Add your message"
Push to the branch: git push origin feature/your-feature-name
Open a Pull Request


👤 Author
Shriyam Rastogi

⭐ If you found this project helpful, please consider giving it a star on GitHub!
