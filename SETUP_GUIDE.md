# 🚀 Secure AI-Powered ERP System - Setup Guide

## 📋 Prerequisites

### Required Software:
1. **Node.js** (v16 or higher)
2. **MongoDB** (v4.4 or higher)
3. **Git**
4. **VS Code** (recommended)

### Optional Services:
1. **IPFS** (for distributed storage)
2. **Ethereum Wallet** (for blockchain features)
3. **Power BI Desktop** (for analytics dashboards)

---

## 🛠️ Step-by-Step Setup

### Step 1: Install Dependencies

#### Backend Dependencies:
```bash
cd server
npm install
```

#### Frontend Dependencies:
```bash
cd client
npm install
```

### Step 2: Environment Configuration

#### Create `.env` file in `server/` directory:
```bash
cd server
```

Create `.env` file with:
```env
# Database Configuration
MONGO_URI=mongodb://127.0.0.1:27017/secure_erp

# API Configuration
PORT=5000
CLIENT_URL=http://localhost:3000

# AI Services
GEMINI_API_KEY=your_actual_gemini_api_key_here

# Security Configuration
MASTER_ENCRYPTION_KEY=your_256_bit_hex_key_here
SERVER_ID=erp-server-1
RESTRICTED_IPS=

# IPFS Configuration (Optional)
IPFS_PROJECT_ID=your_ipfs_project_id
IPFS_PROJECT_SECRET=your_ipfs_project_secret

# Blockchain Configuration (Optional)
ETHEREUM_RPC_URL=https://mainnet.infura.io/v3/YOUR_PROJECT_ID
CONTRACT_ADDRESS=0x...
```

### Step 3: Start MongoDB

#### Option A: Local MongoDB
```bash
# Start MongoDB service
mongod

# Or on Windows
net start MongoDB
```

#### Option B: MongoDB Atlas (Cloud)
1. Create account at https://www.mongodb.com/atlas
2. Create free cluster
3. Get connection string
4. Update `MONGO_URI` in `.env`

### Step 4: Start Backend Server

```bash
cd server
npm start
```

**Expected Output:**
```
> college-erp-backend@1.0.0 start
> node server.js

Secure ERP server running on port 5000
MongoDB connected
IPFS client initialized
Digital signature services ready
AI chatbot services ready
```

### Step 5: Start Frontend Application

Open new terminal:
```bash
cd client
npm start
```

**Expected Output:**
```
> sesec@0.1.0 start
> react-scripts start

Starting the development server...
Compiled successfully!

You can now view sesec in the browser.
  Local:            http://localhost:3000
  On Your Network:  http://192.168.1.100:3000
```

---

## 🌐 Access Your System

### Main Application:
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000
- **API Documentation:** http://localhost:5000/api/docs

### Test Endpoints:
- **Health Check:** http://localhost:5000/test
- **API Status:** http://localhost:5000/api/powerbi/health

---

## 📱 First-Time Setup

### 1. Create Admin Account
1. Go to http://localhost:3000/signup
2. Register with:
   - **Email:** admin@college.edu
   - **Password:** AdminPass123!
   - **Role:** Admin
   - **Department:** Administration

### 2. Login to System
1. Go to http://localhost:3000/login
2. Use admin credentials
3. Access dashboard

### 3. Configure AI Services
1. Get Gemini API key from https://aistudio.google.com
2. Update `GEMINI_API_KEY` in `.env`
3. Restart backend server

---

## 🔧 Testing Features

### Document Verification:
1. Go to Documents section
2. Upload a PDF/image file
3. Verify blockchain integration
4. Scan QR code for verification

### AI Chatbot:
1. Go to AI Analytics page
2. Test chatbot with questions:
   - "What are the admission requirements?"
   - "How much is the fee for computer science?"
   - "When are the final exams?"

### Student Performance Analysis:
1. Go to Performance section
2. Analyze student data
3. View ML predictions
4. Check recommendations

### Power BI Dashboards:
1. Access admin dashboard
2. View analytics charts
3. Export data to Excel
4. Refresh dashboard cache

---

## 🛡️ Security Features

### Multi-Factor Authentication:
1. Go to Profile Settings
2. Enable MFA
3. Scan QR code with authenticator app
4. Verify setup

### Digital Signatures:
1. Upload a document
2. Sign with authority key
3. Verify signature integrity

### Blockchain Verification:
1. Upload important documents
2. Check blockchain records
3. Verify document integrity

---

## 📊 Analytics Setup

### Power BI Integration:
1. Install Power BI Desktop
2. Connect to API endpoints:
   - Student data: `http://localhost:5000/api/powerbi/student/:id`
   - Admin data: `http://localhost:5000/api/powerbi/admin`
   - Faculty data: `http://localhost:5000/api/powerbi/faculty/:id`

### Create Dashboards:
1. Import data from API
2. Create visualizations
3. Set up automatic refresh
4. Publish reports

---

## 🔍 Troubleshooting

### Common Issues:

#### 1. MongoDB Connection Error
```
Error: MongoDB connection failed
```
**Solution:**
- Check if MongoDB is running
- Verify connection string in `.env`
- Check network connectivity

#### 2. Port Already in Use
```
Error: listen EADDRINUSE :::5000
```
**Solution:**
```bash
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process
taskkill /PID <PID> /F

# Or use different port
PORT=5001 npm start
```

#### 3. Module Not Found
```
Error: Cannot find module 'helmet'
```
**Solution:**
```bash
cd server
npm install
```

#### 4. CORS Error
```
Error: Access-Control-Allow-Origin
```
**Solution:**
- Check `CLIENT_URL` in `.env`
- Ensure frontend is running on correct port

#### 5. AI Services Not Working
```
Error: Gemini API key missing
```
**Solution:**
- Get API key from Google AI Studio
- Update `GEMINI_API_KEY` in `.env`
- Restart server

---

## 🚀 Production Deployment

### Environment Setup:
```env
NODE_ENV=production
PORT=80
CLIENT_URL=https://your-domain.com
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/erp
```

### Security Configuration:
1. Use HTTPS certificates
2. Configure firewall
3. Set up reverse proxy (Nginx)
4. Enable monitoring

### Database Setup:
1. Use MongoDB Atlas
2. Configure replica set
3. Set up backups
4. Monitor performance

---

## 📞 Support & Resources

### Documentation:
- **System Architecture:** `SYSTEM_ARCHITECTURE.md`
- **API Documentation:** `API_DOCUMENTATION.md`
- **Setup Guide:** `SETUP_GUIDE.md` (this file)

### Quick Commands:
```bash
# Start development server
cd server && npm start

# Start frontend
cd client && npm start

# Install dependencies
npm install

# Check MongoDB status
net start MongoDB

# View logs
tail -f logs/app.log

# Run tests
npm test
```

### API Testing:
```bash
# Test health endpoint
curl http://localhost:5000/test

# Test API with authentication
curl -H "Authorization: Bearer <token>" http://localhost:5000/api/stats/dashboard-summary
```

---

## 🎯 Next Steps

1. **Explore Features:** Test all modules and features
2. **Configure Services:** Set up AI and blockchain services
3. **Create Content:** Add sample data for testing
4. **Customize:** Modify themes and configurations
5. **Deploy:** Prepare for production deployment

---

## 📈 Performance Tips

### Backend Optimization:
- Enable MongoDB indexing
- Use Redis for caching
- Implement rate limiting
- Monitor memory usage

### Frontend Optimization:
- Enable code splitting
- Use lazy loading
- Optimize images
- Enable compression

### Database Optimization:
- Create proper indexes
- Use aggregation pipelines
- Implement connection pooling
- Monitor query performance

---

**🎉 Your Secure AI-Powered ERP System is now ready!**

For any issues or questions, refer to the documentation files or check the console logs for detailed error messages.
