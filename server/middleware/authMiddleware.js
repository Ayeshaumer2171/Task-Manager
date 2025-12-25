const jwt = require('jsonwebtoken');

const User = require('../models/User');

exports.protect = async (req, res, next) => {

  let token;

  if (req.cookies.token) {

    try {

      token = req.cookies.token;

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      next();

    } catch (error) {

      return res.status(401).json({ message: 'Not authorized, token failed' });

    }

  } else {

    return res.status(401).json({ message: 'Not authorized, no token' });

  }

};


exports.admin=async(req,res,next)=>{
  if(req.user.role!=='admin'){
    return res.status(401).json({message:'Not authorized,admin only'})
  }
  next();

}