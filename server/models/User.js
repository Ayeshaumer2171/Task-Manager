const mongoose = require('mongoose');

const bcrypt = require('bcryptjs');


const UserSchema = new mongoose.Schema({

  username: {

    type: String,

    required: true,

    unique: true,

  },

  email: {

    type: String,

    required: true,

    unique: true,

  },

  password: {

    type: String,

    required: true,

  },

  role: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user',
  },

});


UserSchema.pre('save', function (next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) {
    return next();
  }
  
  const user = this;
  
  // Check if password is already hashed (starts with $2a$, $2b$, or $2y$)
  if (user.password && (user.password.startsWith('$2a$') || user.password.startsWith('$2b$') || user.password.startsWith('$2y$'))) {
    return next(); // Password is already hashed, skip
  }
  
  // Hash password with bcrypt
  bcrypt.genSalt(10, (err, salt) => {
    if (err) {
      console.error('Error generating salt:', err);
      return next(err);
    }
    
    bcrypt.hash(user.password, salt, (err, hash) => {
      if (err) {
        console.error('Error hashing password:', err);
        return next(err);
      }
      user.password = hash;
      console.log('Password hashed successfully');
      next();
    });
  });
});

UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', UserSchema);

module.exports = User;