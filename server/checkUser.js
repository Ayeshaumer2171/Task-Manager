// Quick script to check if a user exists in the database
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const checkUser = async (email) => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected!');
    
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    
    if (!user) {
      // Try case-insensitive search
      const userAlt = await User.findOne({ email: new RegExp(`^${normalizedEmail}$`, 'i') });
      if (userAlt) {
        console.log('User found (different case):');
        console.log('Email:', userAlt.email);
        console.log('Username:', userAlt.username);
        console.log('Role:', userAlt.role);
        console.log('Password is hashed:', userAlt.password ? userAlt.password.startsWith('$2') : 'No password');
      } else {
        console.log(`User with email ${email} not found!`);
        // List all users
        const allUsers = await User.find({}, 'email username role');
        console.log('\nAll users in database:');
        allUsers.forEach(u => console.log(`- ${u.email} (${u.username}) - ${u.role}`));
      }
    } else {
      console.log('User found:');
      console.log('Email:', user.email);
      console.log('Username:', user.username);
      console.log('Role:', user.role);
      console.log('Password is hashed:', user.password ? user.password.startsWith('$2') : 'No password');
    }
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

const email = process.argv[2] || 'alizaumer03@gmail.com';
console.log(`Checking for user: ${email}\n`);
checkUser(email);

