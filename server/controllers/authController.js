
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET is not configured in environment variables');
        throw new Error('JWT_SECRET is not configured');
    }
    try {
        return jwt.sign({ id }, process.env.JWT_SECRET, {
            expiresIn: '1h',
        });
    } catch (error) {
        console.error('Error generating token:', error);
        throw error;
    }
};


exports.registerUser = async (req, res) => {

    const { username, email, password, role } = req.body;
    
    console.log('Registration request received:', {
        username,
        email,
        role: role,
        roleType: typeof role,
        hasPassword: !!password
    });
    
    try {
        // Normalize email and username for checking and creating
        const normalizedEmail = email.toLowerCase().trim();
        const normalizedUsername = username.trim();
        
        // Check if user exists by email or username (case-insensitive email)
        const userExists = await User.findOne({ 
            $or: [
                { email: new RegExp(`^${normalizedEmail}$`, 'i') }, 
                { username: normalizedUsername }
            ] 
        });
        
        if (userExists) {
            if (userExists.email.toLowerCase() === normalizedEmail) {
                return res.status(400).json({ message: 'User with this email already exists' });
            }
            if (userExists.username === normalizedUsername) {
                return res.status(400).json({ message: 'User with this username already exists' });
            }
        }

        // Validate role if provided
        let userRole = 'user'; // default
        if (role) {
            const roleLower = role.toString().toLowerCase().trim();
            if (roleLower === 'admin' || roleLower === 'user') {
                userRole = roleLower;
            } else {
                console.warn(`Invalid role provided: ${role}, defaulting to 'user'`);
            }
        }
        
        console.log(`Registering user with role: ${userRole}`);
        
        const user = await User.create({ 
            username: normalizedUsername, 
            email: normalizedEmail, 
            password, 
            role: userRole 
        });
        
        if (!user) {
            return res.status(400).json({ message: 'Failed to create user' });
        }
        
        // Verify password was hashed
        if (!user.password.startsWith('$2')) {
            console.error('WARNING: Password was not hashed! This is a security issue.');
            // Delete the user if password wasn't hashed
            await User.deleteOne({ _id: user._id });
            return res.status(500).json({ message: 'Registration failed: Password encryption error' });
        }
        
        try {
            const token = generateToken(user._id);
            res.cookie('token', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                maxAge: 3600000,
                sameSite: 'lax'
            });
            
            const responseData = { 
                id: user.id, 
                username: user.username, 
                email: user.email, 
                role: user.role 
            };
            
            console.log('Registration successful:', responseData);
            return res.status(201).json(responseData);
        } catch (tokenError) {
            console.error('Token generation error during registration:', tokenError);
            // User was created but token generation failed - delete user for security
            await User.deleteOne({ _id: user._id });
            return res.status(500).json({ 
                message: 'Registration failed: Unable to generate authentication token',
                error: process.env.NODE_ENV === 'development' ? tokenError.message : undefined
            });
        }
    } catch (error) {
        console.error('Registration error:', error);
        console.error('Error details:', {
            name: error.name,
            message: error.message,
            code: error.code,
            errors: error.errors
        });
        
        // Handle duplicate key errors
        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern)[0];
            return res.status(400).json({ 
                message: `User with this ${field} already exists` 
            });
        }
        
        // Handle validation errors (like enum role validation)
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(e => e.message).join(', ');
            return res.status(400).json({ 
                message: `Validation error: ${errors}` 
            });
        }
        
        res.status(500).json({ 
            message: error.message || 'Server error during registration',
            details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }

}


exports.loginUser = async (req, res) => {

    const { email, password } = req.body;

    try {
        if (!email || !password) {
            return res.status(400).json({ message: 'Please provide email and password' });
        }

        // Normalize email for search (case-insensitive)
        const normalizedEmail = email.toLowerCase().trim();
        
        // Try multiple search methods to find user
        let user = await User.findOne({ email: normalizedEmail });
        
        if (!user) {
            // Try case-insensitive regex search
            user = await User.findOne({ email: new RegExp(`^${normalizedEmail}$`, 'i') });
        }
        
        if (!user) {
            console.log(`Login attempt failed: User not found with email ${email} (normalized: ${normalizedEmail})`);
            // Log all users for debugging (remove in production)
            const allUsers = await User.find({}, 'email username').limit(10);
            console.log('Available users in database:', allUsers.map(u => ({ email: u.email, username: u.username })));
            return res.status(401).json({ message: 'Invalid email or password' });
        }
        
        console.log(`User found: ${user.email}, checking password...`);

        // Check if password is hashed (starts with $2a$, $2b$, or $2y$)
        const isPasswordHashed = user.password && (user.password.startsWith('$2a$') || user.password.startsWith('$2b$') || user.password.startsWith('$2y$'));
        console.log(`Password is hashed: ${isPasswordHashed}`);
        
        let isPasswordMatch = false;
        
        if (!isPasswordHashed) {
            console.error('WARNING: User password is not hashed! This user was likely created before password hashing was implemented.');
            // If password is not hashed, compare directly (for backward compatibility during migration)
            isPasswordMatch = user.password === password;
        } else {
            isPasswordMatch = await user.matchPassword(password);
        }
        
        console.log(`Password match result: ${isPasswordMatch}`);
        
        if (isPasswordMatch) {
            try {
                const token = generateToken(user._id);
                res.cookie('token', token, { 
                    httpOnly: true, 
                    secure: process.env.NODE_ENV === 'production', 
                    maxAge: 3600000,
                    sameSite: 'lax'
                });
                console.log(`Login successful for user: ${user.email}`);
                res.json({ id: user.id, username: user.username, email: user.email, role: user.role });
            } catch (tokenError) {
                console.error('Token generation error:', tokenError);
                return res.status(500).json({ message: 'Server error: Unable to generate authentication token' });
            }
        } else {
            console.log(`Login attempt failed: Invalid password for email ${email}`);
            res.status(401).json({ message: 'Invalid email or password' });
        }

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: error.message || 'Server error during login' });
    }
}


exports.logoutUser = (req, res) => {
  try {
    // Clear the token cookie
    res.cookie('token', '', { 
      httpOnly: true, 
      expires: new Date(0),
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    });

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    // Even if there's an error, try to clear the cookie
    res.cookie('token', '', { 
      httpOnly: true, 
      expires: new Date(0),
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    });
    res.status(200).json({ message: 'Logged out successfully' });
  }
};


exports.getUserProfile = async (req, res) => {

  try {

    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);

    } else {

      res.status(404).json({ message: 'User not found' });
    }

  } catch (error) {
    res.status(500).json({ message: error.message });

  }

};

exports.getAllUsers = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admin can access this endpoint' });
    }
    // Only return users, not admins
    const users = await User.find({ role: 'user' }).select('-password');
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create user (admin only)
exports.createUser = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admin can create users' });
    }

    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide username, email, and password' });
    }

    // Normalize email and username
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsername = username.trim();

    // Check if user exists
    const userExists = await User.findOne({
      $or: [
        { email: new RegExp(`^${normalizedEmail}$`, 'i') },
        { username: normalizedUsername }
      ]
    });

    if (userExists) {
      if (userExists.email.toLowerCase() === normalizedEmail) {
        return res.status(400).json({ message: 'User with this email already exists' });
      }
      if (userExists.username === normalizedUsername) {
        return res.status(400).json({ message: 'User with this username already exists' });
      }
    }

    // Create user with role 'user' (not admin)
    const user = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      role: 'user'
    });

    if (!user) {
      return res.status(400).json({ message: 'Failed to create user' });
    }

    // Verify password was hashed
    if (!user.password.startsWith('$2')) {
      console.error('WARNING: Password was not hashed!');
      await User.deleteOne({ _id: user._id });
      return res.status(500).json({ message: 'Registration failed: Password encryption error' });
    }

    const responseData = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    };

    res.status(201).json(responseData);
  } catch (error) {
    console.error('Create user error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        message: `User with this ${field} already exists`
      });
    }

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(e => e.message).join(', ');
      return res.status(400).json({
        message: `Validation error: ${errors}`
      });
    }

    res.status(500).json({
      message: error.message || 'Server error during user creation'
    });
  }
};

// Update user (admin only)
exports.updateUser = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admin can update users' });
    }

    const { id } = req.params;
    const { username, email, password } = req.body;

    // Find the user (only allow updating users, not admins)
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Cannot update admin users' });
    }

    // Update fields if provided
    if (username) {
      const normalizedUsername = username.trim();
      // Check if username is already taken by another user
      const existingUser = await User.findOne({ 
        username: normalizedUsername,
        _id: { $ne: id }
      });
      if (existingUser) {
        return res.status(400).json({ message: 'Username already taken' });
      }
      user.username = normalizedUsername;
    }

    if (email) {
      const normalizedEmail = email.toLowerCase().trim();
      // Check if email is already taken by another user
      const existingUser = await User.findOne({
        email: new RegExp(`^${normalizedEmail}$`, 'i'),
        _id: { $ne: id }
      });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already taken' });
      }
      user.email = normalizedEmail;
    }

    if (password) {
      user.password = password; // Will be hashed by pre-save hook
    }

    await user.save();

    const responseData = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    };

    res.status(200).json(responseData);
  } catch (error) {
    console.error('Update user error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        message: `User with this ${field} already exists`
      });
    }

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(e => e.message).join(', ');
      return res.status(400).json({
        message: `Validation error: ${errors}`
      });
    }

    res.status(500).json({
      message: error.message || 'Server error during user update'
    });
  }
};

// Delete user (admin only)
exports.deleteUser = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admin can delete users' });
    }

    const { id } = req.params;

    // Find the user (only allow deleting users, not admins)
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Cannot delete admin users' });
    }

    await User.findByIdAndDelete(id);

    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      message: error.message || 'Server error during user deletion'
    });
  }
};