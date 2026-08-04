# Secure ERP API Documentation

## Base URL
```
Development: http://localhost:5000/api
Production: https://your-domain.com/api
```

## Authentication
All API endpoints (except authentication) require JWT token in Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

---

## 🔐 Authentication Endpoints

### POST /auth/signup
Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "student|faculty|admin",
  "department": "Computer Science"
}
```

**Response:**
```json
{
  "message": "User registered successfully"
}
```

### POST /auth/login
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "student"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "role": "student",
  "name": "John Doe",
  "id": "64f8a1b2c3d4e5f6a7b8c9d0",
  "department": "Computer Science",
  "email": "john@example.com"
}
```

---

## 📄 Document Verification Endpoints

### POST /documents/upload
Upload and verify document with blockchain integration.

**Request:** `multipart/form-data`
- `document`: File (max 10MB)
- `documentType`: string (admission|certificate|transcript|id_proof|fee_receipt)
- `studentId`: string (optional)

**Response:**
```json
{
  "success": true,
  "document": {
    "documentId": "doc_123456789",
    "filename": "transcript.pdf",
    "documentType": "transcript",
    "uploadedAt": "2024-01-15T10:30:00Z",
    "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
    "verificationStatus": "pending"
  }
}
```

### POST /documents/verify/:documentId
Verify document integrity.

**Response:**
```json
{
  "success": true,
  "verification": {
    "documentId": "doc_123456789",
    "filename": "transcript.pdf",
    "valid": true,
    "uploadedAt": "2024-01-15T10:30:00Z",
    "documentType": "transcript",
    "tampered": false,
    "verificationTime": "2024-01-15T11:00:00Z"
  }
}
```

### POST /documents/sign/:documentId
Sign document with digital signature.

**Request Body:**
```json
{
  "authority": "admin|faculty|examination|admission"
}
```

**Response:**
```json
{
  "success": true,
  "signature": {
    "documentId": "doc_123456789",
    "signature": "signature_hash_here",
    "authority": "admin",
    "signerId": "64f8a1b2c3d4e5f6a7b8c9d0",
    "timestamp": "2024-01-15T11:30:00Z",
    "algorithm": "RSA-SHA256"
  }
}
```

---

## 🤖 AI Chatbot Endpoints

### POST /chatbot/chat
Send message to AI chatbot.

**Request Body:**
```json
{
  "message": "What are the admission requirements?",
  "sessionId": "session_123456"
}
```

**Response:**
```json
{
  "success": true,
  "response": {
    "text": "For admission to our engineering programs, you need: 1) Minimum 60% in 12th grade with PCM, 2) Valid JEE score, 3) Personal interview...",
    "intent": "ADMISSION",
    "entities": {},
    "confidence": 0.95,
    "source": "ai",
    "timestamp": "2024-01-15T11:00:00Z"
  }
}
```

### POST /chatbot/classify-intent
Classify message intent without generating response.

**Request Body:**
```json
{
  "message": "When are the final exams?",
  "sessionId": "session_123456"
}
```

**Response:**
```json
{
  "success": true,
  "classification": {
    "intent": "EXAM",
    "confidence": 0.88,
    "entities": {},
    "context": null
  }
}
```

### GET /chatbot/intents
Get available intents and examples.

**Response:**
```json
{
  "success": true,
  "intents": {
    "ADMISSION": {
      "description": "Admission process, requirements, applications",
      "examples": [
        "How do I apply for admission?",
        "What are the admission requirements?"
      ]
    }
  }
}
```

---

## 📊 Student Performance Analysis Endpoints

### POST /performance/analyze/:studentId
Analyze individual student performance using ML.

**Request Body:**
```json
{
  "semester": "3"
}
```

**Response:**
```json
{
  "success": true,
  "analysis": {
    "studentId": "64f8a1b2c3d4e5f6a7b8c9d0",
    "studentName": "John Doe",
    "performanceScore": 0.75,
    "confidence": 0.87,
    "riskLevel": "Low",
    "predictions": {
      "finalGPA": 7.5,
      "graduationProbability": 0.92,
      "employabilityScore": 75
    },
    "recommendations": [
      {
        "type": "excellence",
        "priority": "low",
        "title": "Keep Up the Great Work!",
        "description": "Your performance is excellent. Consider advanced opportunities.",
        "actionItems": ["Explore research opportunities", "Participate in competitions"]
      }
    ]
  }
}
```

### POST /performance/batch-analyze
Analyze multiple students (admin only).

**Request Body:**
```json
{
  "studentIds": ["64f8a1b2c3d4e5f6a7b8c9d0", "64f8a1b2c3d4e5f6a7b8c9d1"],
  "semester": "3"
}
```

**Response:**
```json
{
  "success": true,
  "results": [
    {
      "studentId": "64f8a1b2c3d4e5f6a7b8c9d0",
      "performanceScore": 0.75,
      "riskLevel": "Low"
    }
  ],
  "totalProcessed": 2,
  "successful": 2,
  "failed": 0
}
```

### GET /performance/feature-importance
Get ML model feature importance.

**Response:**
```json
{
  "success": true,
  "featureImportance": [
    {
      "feature": "attendance",
      "importance": 0.284,
      "description": "Regular class attendance and participation"
    },
    {
      "feature": "previousGPA",
      "importance": 0.251,
      "description": "Past academic performance indicators"
    }
  ]
}
```

---

## 📈 Power BI Dashboard Endpoints

### GET /powerbi/student/:studentId
Get student dashboard data.

**Query Parameters:**
- `academicYear`: string (optional)

**Response:**
```json
{
  "success": true,
  "data": {
    "studentInfo": {
      "id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "name": "John Doe",
      "rollNumber": "CS2021001",
      "course": "Computer Science",
      "semester": 3
    },
    "performanceTrends": [
      {
        "semester": 1,
        "averageMarks": 78.5,
        "passRate": 100,
        "totalSubjects": 6
      }
    ],
    "attendanceAnalysis": [
      {
        "month": "2024-01",
        "attendancePercentage": 85,
        "totalClasses": 20,
        "presentClasses": 17
      }
    ],
    "subjectPerformance": [
      {
        "subject": "Data Structures",
        "marks": 82,
        "percentage": 82,
        "grade": "B"
      }
    ]
  }
}
```

### GET /powerbi/admin
Get admin dashboard data (admin only).

**Query Parameters:**
- `academicYear`: string (optional)

**Response:**
```json
{
  "success": true,
  "data": {
    "academicYear": "2023-2024",
    "admissionStats": [
      {
        "course": "Computer Science",
        "totalAdmitted": 120,
        "maleStudents": 72,
        "femaleStudents": 48,
        "averageEntranceScore": 85.2
      }
    ],
    "feeInsights": {
      "statusBreakdown": [
        {"_id": "paid", "count": 450, "totalAmount": 4500000}
      ],
      "monthlyTrends": [
        {
          "month": "2024-01",
          "totalDue": 1000000,
          "totalPaid": 950000,
          "collectionRate": 95
        }
      ]
    }
  }
}
```

### POST /powerbi/export/:dataType
Export data to Excel.

**Request Body:**
```json
{
  "filters": {
    "academicYear": "2023-2024",
    "department": "Computer Science"
  }
}
```

**Response:**
```json
{
  "success": true,
  "export": {
    "filename": "student_performance_1642248000000.xlsx",
    "filepath": "./exports/student_performance_1642248000000.xlsx",
    "records": 150,
    "exportedAt": "2024-01-15T12:00:00Z"
  }
}
```

---

## ⛓️ Blockchain Endpoints

### POST /blockchain/fee-contract
Create fee management smart contract.

**Request Body:**
```json
{
  "studentId": "64f8a1b2c3d4e5f6a7b8c9d0",
  "amount": 120000,
  "dueDate": "2024-02-15T00:00:00Z",
  "installmentPlan": true
}
```

**Response:**
```json
{
  "success": true,
  "transaction": {
    "transactionHash": "0x1234567890abcdef...",
    "blockNumber": 12345,
    "gasUsed": "21000",
    "status": "success",
    "message": "Fee contract created"
  }
}
```

### POST /blockchain/issue-credential
Issue blockchain-verified certificate.

**Request Body:**
```json
{
  "studentId": "64f8a1b2c3d4e5f6a7b8c9d0",
  "credentialType": "degree|certificate|transcript",
  "details": {
    "course": "B.E. Computer Science",
    "grade": "A",
    "completionDate": "2024-06-30"
  },
  "issuerId": "64f8a1b2c3d4e5f6a7b8c9d1"
}
```

**Response:**
```json
{
  "success": true,
  "transaction": {
    "transactionHash": "0x1234567890abcdef...",
    "credentialId": "cred_123456789",
    "message": "Credential issued on blockchain"
  }
}
```

### GET /blockchain/verify-integrity
Verify blockchain integrity.

**Response:**
```json
{
  "valid": true,
  "message": "Chain integrity verified",
  "totalBlocks": 150,
  "lastBlockHash": "0xabcdef1234567890...",
  "verificationTime": "2024-01-15T12:30:00Z"
}
```

---

## 📊 Analytics Endpoints

### GET /stats/dashboard-summary
Get dashboard statistics.

**Response:**
```json
{
  "totalStudents": 1200,
  "totalFaculty": 85,
  "averageAttendance": 78.5,
  "feeCollectionRate": 92.3,
  "upcomingExams": 5,
  "recentNotices": 3
}
```

### GET /stats/performance-metrics
Get performance metrics (admin only).

**Response:**
```json
{
  "academicPerformance": {
    "averageGPA": 7.2,
    "passRate": 89.5,
    "topPerformers": 45,
    "atRiskStudents": 23
  },
  "departmentPerformance": [
    {
      "department": "Computer Science",
      "averageGPA": 7.8,
      "passRate": 92.1
    }
  ]
}
```

---

## 🔒 Security Endpoints

### POST /auth/mfa-setup
Setup Multi-Factor Authentication.

**Request Body:**
```json
{
  "userId": "64f8a1b2c3d4e5f6a7b8c9d0"
}
```

**Response:**
```json
{
  "success": true,
  "secret": "JBSWY3DPEHPK3PXP",
  "qrCodeUrl": "otpauth://totp/SecureERP%20(user@domain)?secret=JBSWY3DPEHPK3PXP&issuer=SecureERP",
  "backupCodes": ["ABCD1234", "EFGH5678"]
}
```

### POST /auth/mfa-verify
Verify MFA token.

**Request Body:**
```json
{
  "token": "123456",
  "secret": "JBSWY3DPEHPK3PXP"
}
```

**Response:**
```json
{
  "success": true,
  "verified": true
}
```

---

## 📝 Error Responses

All endpoints return consistent error format:

```json
{
  "success": false,
  "error": "Error message description",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-15T12:00:00Z"
}
```

### Common Error Codes:
- `UNAUTHORIZED` (401): Invalid or missing authentication
- `FORBIDDEN` (403): Insufficient permissions
- `NOT_FOUND` (404): Resource not found
- `VALIDATION_ERROR` (400): Invalid request data
- `RATE_LIMIT_EXCEEDED` (429): Too many requests
- `INTERNAL_ERROR` (500): Server error

---

## 🔄 Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **Authentication**: 5 requests per 15 minutes per IP
- **File Upload**: 10 requests per hour per user

---

## 📱 SDK Examples

### JavaScript/Node.js
```javascript
const axios = require('axios');

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Upload document
const uploadDocument = async (file, documentType) => {
  const formData = new FormData();
  formData.append('document', file);
  formData.append('documentType', documentType);
  
  const response = await api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  
  return response.data;
};

// Analyze student performance
const analyzePerformance = async (studentId) => {
  const response = await api.post(`/performance/analyze/${studentId}`);
  return response.data;
};
```

### Python
```python
import requests

class SecureERPClient:
    def __init__(self, base_url, token):
        self.base_url = base_url
        self.headers = {'Authorization': f'Bearer {token}'}
    
    def upload_document(self, file_path, document_type):
        with open(file_path, 'rb') as f:
            files = {'document': f}
            data = {'documentType': document_type}
            response = requests.post(
                f'{self.base_url}/documents/upload',
                files=files,
                data=data,
                headers=self.headers
            )
        return response.json()
    
    def analyze_performance(self, student_id):
        response = requests.post(
            f'{self.base_url}/performance/analyze/{student_id}',
            headers=self.headers
        )
        return response.json()
```

---

## 🧪 Testing

### Test Environment
```
Base URL: http://localhost:5000/api
Test User: test@example.com
Test Password: TestPass123!
```

### Postman Collection
A complete Postman collection is available at `/tests/postman-collection.json`

---

## 📞 Support

For API support and questions:
- **Documentation**: https://docs.erp.college.edu
- **Status Page**: https://status.erp.college.edu
- **Support Email**: api-support@erp.college.edu
- **GitHub Issues**: https://github.com/college/erp/issues

---

*This API documentation covers all endpoints for the Secure AI-Powered ERP System. For more detailed implementation examples, please refer to the SDK documentation.*
