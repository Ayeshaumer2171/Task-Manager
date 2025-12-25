# Complete Setup Instructions

## CRITICAL: Environment Variables

Create a `.env` file in the `server` directory with:

```
MONGO_URI=your_mongodb_connection_string_here
JWT_SECRET=your_random_secret_key_here_at_least_32_characters
PORT=5000
```

**Important:**
- Replace `your_mongodb_connection_string_here` with your actual MongoDB connection string
- Replace `your_random_secret_key_here_at_least_32_characters` with a random string (e.g., `my_super_secret_jwt_key_123456789`)

## Step-by-Step Setup

### 1. Start the Server

```bash
cd server
npm install  # If not already done
node app.js
```

**You should see:**
- ✅ MongoDB connected!
- ✅ Server running on port 5000

If you see errors about JWT_SECRET or MONGO_URI, check your `.env` file.

### 2. Start the Client

```bash
cd client
npm install  # If not already done
npm start
```

The client will run on `http://localhost:3000`

### 3. Test Registration

1. Go to `http://localhost:3000/register`
2. Fill in the form:
   - Username: any username
   - Email: any email
   - Password: any password
   - Role: Select "User" or "Admin"
3. Click "Register"

**Expected behavior:**
- Success toast appears
- Redirects to appropriate dashboard:
  - `/admin/dashboard` for Admin
  - `/user/dashboard` for User

### 4. Test Login

1. Go to `http://localhost:3000/login`
2. Enter the email and password you used for registration
3. Click "Login"

**Expected behavior:**
- Success toast appears
- Redirects to appropriate dashboard

## Troubleshooting

### If registration/login fails:

1. **Check Server Console:**
   - Look for error messages
   - Check if MongoDB is connected
   - Check if JWT_SECRET is set

2. **Check Browser Console (F12):**
   - Look for error messages
   - Check network tab for failed requests

3. **Common Issues:**
   - **ECONNRESET/ECONNREFUSED**: Server is not running or crashed
   - **500 Internal Server Error**: Check server console for detailed error
   - **401 Unauthorized**: Invalid credentials or token issue
   - **Password not hashed**: User was created before password hashing fix - delete and re-register

### Delete Old Users with Plain Text Passwords

If you have users with plain text passwords in the database:
1. Delete them from MongoDB Atlas
2. Re-register them (passwords will now be hashed)

## Files Modified

- ✅ Server error handling improved
- ✅ Password hashing fixed
- ✅ Registration/login flow fixed
- ✅ Redirect to dashboard fixed
- ✅ Role handling fixed (both admin and user work)

