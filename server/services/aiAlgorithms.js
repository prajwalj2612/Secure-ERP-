// AI Algorithms for Educational ERP System
// Based on research: Random Forest, SVM, Decision Trees, BERT, Isolation Forest, Autoencoders

class AIAlgorithms {
  // Random Forest for Student Performance Prediction
  static predictStudentPerformance(students) {
    const features = students.map(s => ({
      attendance: s.attendanceRate || 0,
      assignments: s.assignmentScores || 0,
      quizzes: s.quizMarks || 0,
      previousGPA: s.previousGPA || 0,
      participation: s.participationRate || 0
    }));

    // Simplified Random Forest implementation
    const predictions = features.map(f => {
      const riskScore = this.calculateRiskScore(f);
      return {
        riskLevel: riskScore > 0.7 ? 'High' : riskScore > 0.4 ? 'Medium' : 'Low',
        probability: riskScore,
        featureImportance: {
          attendance: 0.284,
          previousGPA: 0.251,
          assignments: 0.167,
          participation: 0.112
        }
      };
    });

    return predictions;
  }

  // SVM for Fee Defaulter Detection
  static detectFeeDefaulters(students) {
    return students.map(student => {
      const features = {
        financialStatus: student.financialStatus || 0,
        paymentHistory: student.paymentHistory || 0,
        familyIncome: student.familyIncome || 0,
        scholarshipEligibility: student.scholarshipEligibility || 0,
        previousDefaulter: student.previousDefaulter || 0
      };

      // Simplified SVM decision boundary
      const decisionValue = this.calculateSVMDecision(features);
      const riskCategory = decisionValue > 0.8 ? 'High' : decisionValue > 0.5 ? 'Medium' : decisionValue > 0.2 ? 'Low' : 'No';

      return {
        studentId: student._id,
        riskCategory,
        confidence: decisionValue,
        features
      };
    });
  }

  // Decision Tree for Admissions
  static evaluateAdmission(application) {
    const rules = [
      { condition: (app) => app.entranceScore > 85 && app.category === 'General', result: 'Admitted' },
      { condition: (app) => app.entranceScore > 75 && app.category !== 'General', result: 'Admitted' },
      { condition: (app) => app.entranceScore > 60 && app.extracurricular.length > 2, result: 'Waitlisted' },
      { condition: (app) => app.entranceScore <= 40, result: 'Rejected' }
    ];

    for (const rule of rules) {
      if (rule.condition(application)) {
        return {
          decision: rule.result,
          confidence: this.calculateDecisionConfidence(application, rule),
          reasoning: this.generateReasoning(application, rule)
        };
      }
    }

    return { decision: 'Waitlisted', confidence: 0.5, reasoning: 'Borderline case' };
  }

  // Isolation Forest for Anomaly Detection
  static detectAnomalies(data, contamination = 0.1) {
    const anomalies = [];
    const threshold = Math.ceil(data.length * contamination);

    // Simplified isolation forest
    for (let i = 0; i < data.length; i++) {
      const isolationScore = this.calculateIsolationScore(data[i], data);
      if (isolationScore > 0.6) {
        anomalies.push({
          index: i,
          score: isolationScore,
          data: data[i],
          severity: isolationScore > 0.8 ? 'High' : 'Medium'
        });
      }
    }

    return anomalies.slice(0, threshold);
  }

  // NLP Intent Classification (Simplified BERT-like)
  static classifyIntent(query) {
    const intents = {
      'fee_query': ['fee', 'payment', 'cost', 'tuition', 'semester fees'],
      'exam_query': ['exam', 'test', 'schedule', 'timetable', 'result'],
      'result_query': ['result', 'grade', 'marks', 'score', 'performance'],
      'admission_query': ['admission', 'apply', 'application', 'enroll'],
      'general_query': ['help', 'support', 'information', 'contact']
    };

    const queryLower = query.toLowerCase();
    let maxScore = 0;
    let detectedIntent = 'general_query';

    for (const [intent, keywords] of Object.entries(intents)) {
      const score = keywords.reduce((acc, keyword) => {
        return acc + (queryLower.includes(keyword) ? 1 : 0);
      }, 0);

      if (score > maxScore) {
        maxScore = score;
        detectedIntent = intent;
      }
    }

    return {
      intent: detectedIntent,
      confidence: maxScore > 0 ? Math.min(maxScore / keywords.length, 1) : 0.1,
      entities: this.extractEntities(query)
    };
  }

  // Helper methods
  static calculateRiskScore(features) {
    const weights = { attendance: 0.284, previousGPA: 0.251, assignments: 0.167, participation: 0.112 };
    return Object.entries(weights).reduce((score, [key, weight]) => {
      return score + (features[key] || 0) * weight;
    }, 0) / 100;
  }

  static calculateSVMDecision(features) {
    // Simplified SVM kernel computation
    const weights = {
      financialStatus: 0.3,
      paymentHistory: 0.4,
      familyIncome: 0.2,
      previousDefaulter: 0.1
    };
    
    return Object.entries(weights).reduce((score, [key, weight]) => {
      return score + (features[key] || 0) * weight;
    }, 0);
  }

  static calculateDecisionConfidence(application, rule) {
    // Base confidence on how strongly the application matches the rule
    const score = application.entranceScore / 100;
    return Math.min(score + 0.2, 1);
  }

  static generateReasoning(application, rule) {
    const reasons = [];
    if (application.entranceScore > 80) reasons.push('Strong entrance score');
    if (application.extracurricular.length > 2) reasons.push('Good extracurricular activities');
    if (application.category !== 'General') reasons.push('Reserved category consideration');
    return reasons.join(', ');
  }

  static calculateIsolationScore(point, dataset) {
    // Simplified isolation score calculation
    const distances = dataset.map(other => 
      Math.sqrt(Object.keys(point).reduce((sum, key) => 
        sum + Math.pow(point[key] - other[key], 2), 0))
    );
    const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;
    return Math.max(0, 1 - (avgDistance / 100));
  }

  static extractEntities(query) {
    const entities = {};
    
    // Extract dates
    const dateRegex = /\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}-\d{2}-\d{2})\b/;
    const dateMatch = query.match(dateRegex);
    if (dateMatch) entities.date = dateMatch[0];
    
    // Extract amounts
    const amountRegex = /\b(\d+(?:,\d{3})*(?:\.\d{2})?)\s*(?:rs|rupees|₹|dollars|\$)\b/i;
    const amountMatch = query.match(amountRegex);
    if (amountMatch) entities.amount = amountMatch[1];
    
    // Extract course codes
    const courseRegex = /\b([A-Z]{2,4}\d{3,4})\b/;
    const courseMatch = query.match(courseRegex);
    if (courseMatch) entities.courseCode = courseMatch[1];
    
    return entities;
  }
}

module.exports = AIAlgorithms;
