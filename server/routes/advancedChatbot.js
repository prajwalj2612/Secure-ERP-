const express = require('express');
const router = express.Router();
const advancedChatbot = require('../services/advancedChatbot');
const enhancedSecurity = require('../services/enhancedSecurity');

// Enhanced Chat Endpoint
router.post('/chat', async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user?.id;
    const userInfo = req.user ? {
      id: req.user._id,
      name: req.user.name,
      role: req.user.role,
      department: req.user.department
    } : null;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Generate response
    const response = await advancedChatbot.generateResponse(
      message,
      sessionId || userId,
      userInfo
    );

    // Log chat interaction
    await enhancedSecurity.logSecurityEvent({
      type: 'CHAT_INTERACTION',
      userId,
      sessionId: sessionId || userId,
      message: enhancedSecurity.sanitizeData({ text: message }),
      intent: response.intent,
      confidence: response.confidence,
      ipAddress: req.ip,
      description: `Chat interaction - Intent: ${response.intent}`
    });

    res.json({
      success: true,
      response: {
        text: response.text,
        intent: response.intent,
        entities: response.entities,
        confidence: response.confidence,
        source: response.source,
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Intent Classification Only
router.post('/classify-intent', async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user?.id;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const classification = advancedChatbot.classifyIntent(
      message,
      sessionId || userId
    );

    const entities = advancedChatbot.extractEntities(message);

    res.json({
      success: true,
      classification: {
        intent: classification.intent,
        confidence: classification.confidence,
        entities,
        context: classification.context
      }
    });

  } catch (error) {
    console.error('Intent classification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get Chat Analytics
router.get('/analytics', async (req, res) => {
  try {
    const userId = req.user?.id;

    // Check admin permissions for analytics
    const permission = enhancedSecurity.checkPermission(
      req.user.role,
      'analytics',
      'read',
      { userId }
    );

    if (!permission.allowed) {
      return res.status(403).json({ error: permission.reason });
    }

    const analytics = advancedChatbot.getAnalytics();

    res.json({
      success: true,
      analytics
    });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Clear Chat Context
router.delete('/context/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user?.id;

    // Users can only clear their own context
    if (req.user.role !== 'admin' && userId !== sessionId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    advancedChatbot.clearContext(sessionId);

    // Log context clearing
    await enhancedSecurity.logSecurityEvent({
      type: 'CHAT_CONTEXT_CLEARED',
      userId,
      sessionId,
      ipAddress: req.ip,
      description: `Chat context cleared for session ${sessionId}`
    });

    res.json({
      success: true,
      message: 'Chat context cleared successfully'
    });

  } catch (error) {
    console.error('Context clear error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get Available Intents
router.get('/intents', (req, res) => {
  try {
    const intents = {
      ADMISSION: {
        description: 'Admission process, requirements, applications',
        examples: [
          'How do I apply for admission?',
          'What are the admission requirements?',
          'When is the admission deadline?'
        ]
      },
      FEE: {
        description: 'Fee structure, payments, scholarships',
        examples: [
          'What is the fee for computer science?',
          'How can I pay my fees?',
          'Are there any scholarships available?'
        ]
      },
      EXAM: {
        description: 'Exam schedules, results, grading',
        examples: [
          'When are the final exams?',
          'How can I check my results?',
          'What is the grading system?'
        ]
      },
      COURSE: {
        description: 'Course information, syllabus, schedules',
        examples: [
          'What courses are offered in CS?',
          'Show me the syllabus for data structures',
          'When are the classes scheduled?'
        ]
      },
      FACULTY: {
        description: 'Faculty information, appointments, contacts',
        examples: [
          'Who teaches database systems?',
          'How can I contact my professor?',
          'When are faculty office hours?'
        ]
      },
      DOCUMENT: {
        description: 'Document submission, verification, certificates',
        examples: [
          'How do I upload my documents?',
          'Where can I get my certificates?',
          'How to verify document authenticity?'
        ]
      },
      ATTENDANCE: {
        description: 'Attendance tracking, leave applications',
        examples: [
          'What is my attendance percentage?',
          'How to apply for leave?',
          'What is the minimum attendance requirement?'
        ]
      },
      GENERAL: {
        description: 'General help and support',
        examples: [
          'Hello',
          'Help',
          'Contact information',
          'How to use the portal?'
        ]
      }
    };

    res.json({
      success: true,
      intents
    });

  } catch (error) {
    console.error('Intents error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Training Data Feedback
router.post('/feedback', async (req, res) => {
  try {
    const { sessionId, message, predictedIntent, correctIntent, rating } = req.body;
    const userId = req.user?.id;

    if (!sessionId || !message || !predictedIntent) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Log feedback for model improvement
    await enhancedSecurity.logSecurityEvent({
      type: 'CHAT_FEEDBACK',
      userId,
      sessionId,
      feedback: {
        message: enhancedSecurity.sanitizeData({ text: message }),
        predictedIntent,
        correctIntent,
        rating
      },
      ipAddress: req.ip,
      description: 'Chat feedback received for model improvement'
    });

    // In a real system, this would be stored for model retraining
    console.log('Chat feedback received:', {
      sessionId,
      predictedIntent,
      correctIntent,
      rating
    });

    res.json({
      success: true,
      message: 'Feedback recorded successfully'
    });

  } catch (error) {
    console.error('Feedback error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Multi-language Support (Future Enhancement)
router.post('/translate', async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    const userId = req.user?.id;

    if (!text || !targetLanguage) {
      return res.status(400).json({ error: 'Text and target language are required' });
    }

    // This would integrate with translation services
    // For now, return the original text
    res.json({
      success: true,
      translatedText: text,
      originalLanguage: 'en',
      targetLanguage,
      note: 'Translation service not yet implemented'
    });

  } catch (error) {
    console.error('Translation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Voice-to-Text Support (Future Enhancement)
router.post('/voice', async (req, res) => {
  try {
    // This would handle voice input and convert to text
    res.json({
      success: true,
      message: 'Voice input not yet implemented',
      note: 'This endpoint will handle voice-to-text conversion'
    });

  } catch (error) {
    console.error('Voice input error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
