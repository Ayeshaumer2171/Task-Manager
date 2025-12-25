const express = require('express');

const mongoose = require('mongoose');

const dotenv = require('dotenv');

const cookieParser = require('cookie-parser');

const cors = require('cors');

// const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');

const taskRoutes = require('./routes/taskRoutes');

const { notFound, errorHandler } = require('./middleware/errorMiddleware');

dotenv.config();

// Check for required environment variables on startup
if (!process.env.JWT_SECRET) {
  console.error('❌ ERROR: JWT_SECRET is not set in environment variables!');
  console.error('Please add JWT_SECRET to your .env file in the server directory');
  console.error('Example: JWT_SECRET=your_secret_key_here');
}

if (!process.env.MONGO_URI) {
  console.error('❌ ERROR: MONGO_URI is not set in environment variables!');
  console.error('Please add MONGO_URI to your .env file in the server directory');
}

const app = express();

// app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json());

app.use(cookieParser());

const Task = require('./models/Task'); 
const User = require('./models/User');

if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB connected!'))
    .catch(err => {
      console.error('❌ MongoDB connection error:', err);
      console.error('Please check your MONGO_URI in the .env file');
    });
} else {
  console.error('❌ Cannot connect to MongoDB: MONGO_URI not set');
}

    
// mongoose.connect(process.env.MONGO_URI)
//   .then(() => {
//     console.log('MongoDB connected!');

//     // -----------------------------
//     // TEST USER CREATE KARNAY KA CODE
//     // -----------------------------
//     const User = require('./models/User'); // correct path

//     const createTestUser = async () => {
//       try {
//         const testUser = new User({
//           username: 'ayesha',
//           email: 'ayesha@example.com',
//           password: '123456'
//         });

//         await testUser.save();
//         console.log('Test user saved! Collection created.');
//       } catch (error) {
//         if (error.code === 11000) {
//           console.log('User already exists, skipping creation.');
//         } else {
//           console.error(error);
//         }
//       }
//     };

//     createTestUser();
//   })
//   .catch(err => console.error('MongoDB connection error:', err));


// app.use('/api/auth', authRoutes);

// app.use('/api/tasks', taskRoutes);
 
// mongoose.connect(process.env.MONGO_URI)
//     .then(() => console.log('MongoDB connected!'))
//     .catch(err => console.error(err));



//  // Test task create karne ka function
//  const createTestTask = async () => {
//     try {
//         // 1️⃣ User ko ID se fetch karo
//         const userId = '69342738e08d40ca57c459b1'; 
//         const user = await User.findById(userId);

//         if (!user) return console.log('User not found. Pehle test user create karo.');


//         const testTask = new Task({
//             user: user._id,       
//             title: 'Test Task 1',
//             description: 'Ye ek test task hai'
//         });

//         await testTask.save();
//         console.log('Test task saved! Collection created.');
//         process.exit();
//     } catch (error) {
//         console.error(error);
//         process.exit(1);
//     }
// };

// createTestTask();



app.get('/', (req, res) => {

    res.send('MERN Task Manager API is running!');

});


app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// Error handling middleware must be last
app.use(notFound);
app.use(errorHandler);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.error('❌ Unhandled Rejection at:', promise);
  console.error('Reason:', err);
  // Don't exit the process, just log the error
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  // Don't exit the process immediately
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`✅ CORS enabled for: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
});