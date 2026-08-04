const axios = require('axios');

class AdvancedChatbotService {
  constructor() {
    this.intents = {
      ADMISSION: ['admission', 'apply', 'application', 'registration', 'enroll', 'join'],
      FEE: ['fee', 'payment', 'cost', 'tuition', 'installment', 'refund', 'scholarship'],
      EXAM: ['exam', 'test', 'schedule', 'timetable', 'result', 'grade', 'marks'],
      COURSE: ['course', 'subject', 'curriculum', 'syllabus', 'class', 'lecture'],
      FACULTY: ['faculty', 'teacher', 'professor', 'staff', 'mentor'],
      DOCUMENT: ['document', 'certificate', 'transcript', 'id', 'verification'],
      ATTENDANCE: ['attendance', 'present', 'absent', 'leave', 'holiday'],
      GENERAL: ['help', 'support', 'information', 'contact', 'hello', 'hi']
    };

    this.entities = {
      DATE: /\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}-\d{2}-\d{2})\b/,
      AMOUNT: /\b(\d+(?:,\d{3})*(?:\.\d{2})?)\s*(?:rs|rupees|₹|dollars|\$)\b/i,
      COURSE_CODE: /\b([A-Z]{2,4}\d{3,4})\b/,
      STUDENT_ID: /\b(\d{6,10})\b/,
      EMAIL: /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/,
      PHONE: /\b(\+91[-\s]?|0)?[6-9]\d{9}\b/
    };

    this.contextMemory = new Map();
    this.sessionTimeout = 30 * 60 * 1000; // 30 minutes
  }

  // Classify user intent using pattern matching and context
  classifyIntent(message, userId = null) {
    const messageLower = message.toLowerCase();
    let maxScore = 0;
    let detectedIntent = 'GENERAL';

    // Get context from previous messages
    const context = this.getContext(userId);
    
    for (const [intent, keywords] of Object.entries(this.intents)) {
      const score = keywords.reduce((acc, keyword) => {
        return acc + (messageLower.includes(keyword) ? 1 : 0);
      }, 0);

      // Boost score based on context
      if (context && context.lastIntent === intent) {
        // Higher score for continuing same topic
        score * 1.5;
      }

      if (score > maxScore) {
        maxScore = score;
        detectedIntent = intent;
      }
    }

    return {
      intent: detectedIntent,
      confidence: Math.min(maxScore / 3, 1), // Normalize confidence
      context: context
    };
  }

  // Extract entities from message
  extractEntities(message) {
    const entities = {};
    
    for (const [entityType, pattern] of Object.entries(this.entities)) {
      const match = message.match(pattern);
      if (match) {
        entities[entityType] = match[0];
      }
    }

    return entities;
  }

  // Generate response based on intent and entities
  async generateResponse(message, userId = null, userInfo = null) {
    const classification = this.classifyIntent(message, userId);
    const entities = this.extractEntities(message);
    
    // Update context
    this.updateContext(userId, classification.intent, entities);

    try {
      // Try to get response from Gemini API
      const aiResponse = await this.getGeminiResponse(message, classification, entities, userInfo);
      
      if (aiResponse) {
        return {
          text: aiResponse,
          intent: classification.intent,
          entities,
          confidence: classification.confidence,
          source: 'ai'
        };
      }
    } catch (error) {
      console.error('Gemini API failed, using fallback:', error);
    }

    // Fallback to rule-based responses
    const fallbackResponse = this.getFallbackResponse(classification.intent, entities, userInfo);
    
    return {
      text: fallbackResponse,
      intent: classification.intent,
      entities,
      confidence: classification.confidence,
      source: 'rule-based'
    };
  }

  // Get response from Gemini AI
  async getGeminiResponse(message, classification, entities, userInfo) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('Gemini API key not configured');
    }

    const contextPrompt = this.buildContextPrompt(classification, entities, userInfo);
    const fullPrompt = `${contextPrompt}\n\nUser: ${message}\n\nProvide a helpful, professional response as an ERP assistant:`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: fullPrompt }] }]
      },
      {
        headers: { 'Content-Type': 'application/json' }
      }
    );

    return response.data.candidates?.[0]?.content?.parts?.[0]?.text || null;
  }

  // Build context-aware prompt for AI
  buildContextPrompt(classification, entities, userInfo) {
    let prompt = `You are an intelligent ERP assistant for an engineering college. `;
    
    if (userInfo) {
      prompt += `User context: ${userInfo.role} - ${userInfo.name}. `;
    }

    prompt += `Intent: ${classification.intent}. `;
    
    if (Object.keys(entities).length > 0) {
      prompt += `Extracted entities: ${JSON.stringify(entities)}. `;
    }

    switch (classification.intent) {
      case 'ADMISSION':
        prompt += 'Help with admission process, requirements, dates, and application status.';
        break;
      case 'FEE':
        prompt += 'Provide information about fee structure, payment methods, deadlines, and scholarships.';
        break;
      case 'EXAM':
        prompt += 'Assist with exam schedules, results, grading policies, and preparation tips.';
        break;
      case 'COURSE':
        prompt += 'Help with course information, syllabus, schedules, and academic planning.';
        break;
      case 'FACULTY':
        prompt += 'Provide faculty information, availability, and appointment scheduling.';
        break;
      case 'DOCUMENT':
        prompt += 'Assist with document submission, verification, and certificate requests.';
        break;
      case 'ATTENDANCE':
        prompt += 'Help with attendance tracking, leave applications, and attendance policies.';
        break;
      default:
        prompt += 'Provide general assistance and guide users to appropriate resources.';
    }

    return prompt;
  }

  // Fallback rule-based responses
  getFallbackResponse(intent, entities, userInfo) {
    const responses = {
      ADMISSION: {
        default: "I can help you with the admission process. Our engineering college offers programs in Computer Science, Information Technology, Electronics, and Mechanical Engineering. Admission is based on entrance exam scores and merit. Would you like specific information about any program?",
        withDate: entities.DATE ? `Admissions for the upcoming semester close on ${entities.DATE}. Please ensure you submit all required documents before this date.` : null,
        withCourse: entities.COURSE_CODE ? `For ${entities.COURSE_CODE}, you need a minimum of 60% in PCM and a valid JEE score.` : null
      },
      FEE: {
        default: "Our fee structure varies by program. Annual tuition ranges from ₹80,000 to ₹120,000. We offer installment payment options and scholarships for meritorious students. Would you like detailed fee information for a specific program?",
        withAmount: entities.AMOUNT ? `The amount ${entities.AMOUNT} appears to be partial payment. Please contact the accounts department for the complete fee breakdown.` : null
      },
      EXAM: {
        default: "Exams are conducted twice a year - semester exams in December/May and supplementary exams in February/July. Results are typically announced within 30 days. You can check your exam schedule and results on the student portal.",
        withCourse: entities.COURSE_CODE ? `The ${entities.COURSE_CODE} exam is scheduled for next week. Please check the student portal for exact date and time.` : null
      },
      COURSE: {
        default: "We offer 4-year B.E. programs in Computer Science, IT, Electronics & Communication, and Mechanical Engineering. Each program includes core subjects, electives, lab work, and a final year project.",
        withCourse: entities.COURSE_CODE ? `${entities.COURSE_CODE} is a core subject with 4 credits. It includes both theory and practical components.` : null
      },
      FACULTY: {
        default: "Our faculty members are highly qualified with industry experience. You can find faculty information, office hours, and contact details on the portal. Would you like to schedule an appointment with a specific professor?"
      },
      DOCUMENT: {
        default: "Documents can be uploaded through the student portal. All documents are verified using blockchain technology for authenticity. Required documents include mark sheets, ID proof, and certificates."
      },
      ATTENDANCE: {
        default: "Minimum 75% attendance is required to appear for exams. You can apply for leave through the portal for valid reasons. Attendance is updated within 24 hours of each class."
      },
      GENERAL: {
        default: "Hello! I'm your ERP assistant. I can help you with admissions, fees, exams, courses, faculty information, documents, and attendance. How can I assist you today?"
      }
    };

    const intentResponses = responses[intent] || responses.GENERAL;
    
    // Check for entity-specific responses first
    if (entities.DATE && intentResponses.withDate) {
      return intentResponses.withDate;
    }
    if (entities.AMOUNT && intentResponses.withAmount) {
      return intentResponses.withAmount;
    }
    if (entities.COURSE_CODE && intentResponses.withCourse) {
      return intentResponses.withCourse;
    }
    
    return intentResponses.default;
  }

  // Context management
  getContext(userId) {
    if (!userId) return null;
    
    const context = this.contextMemory.get(userId);
    if (!context) return null;
    
    // Check if context has expired
    if (Date.now() - context.timestamp > this.sessionTimeout) {
      this.contextMemory.delete(userId);
      return null;
    }
    
    return context;
  }

  updateContext(userId, intent, entities) {
    if (!userId) return;
    
    this.contextMemory.set(userId, {
      lastIntent: intent,
      entities,
      timestamp: Date.now()
    });
  }

  // Clear context for user
  clearContext(userId) {
    if (userId) {
      this.contextMemory.delete(userId);
    }
  }

  // Get conversation analytics
  getAnalytics() {
    const totalConversations = this.contextMemory.size;
    const intentCounts = {};
    
    for (const context of this.contextMemory.values()) {
      intentCounts[context.lastIntent] = (intentCounts[context.lastIntent] || 0) + 1;
    }
    
    return {
      totalConversations,
      intentDistribution: intentCounts,
      activeSessions: this.contextMemory.size
    };
  }
}

module.exports = new AdvancedChatbotService();
