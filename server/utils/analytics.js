function safeAverage(values) {
  if (!values.length) {
    return 0;
  }

  const sum = values.reduce((total, value) => total + value, 0);
  return Number((sum / values.length).toFixed(1));
}

function normalizeFeeStatus(feeStatus, outstandingAmount) {
  if (feeStatus) {
    return feeStatus.toLowerCase();
  }

  if ((outstandingAmount || 0) > 0) {
    return "pending";
  }

  return "cleared";
}

function inferAcademicYear(student) {
  if (student.year !== undefined && student.year !== null && student.year !== "") {
    const numericYear = Number(student.year);
    if (Number.isFinite(numericYear) && numericYear > 0) {
      return numericYear;
    }
  }

  const className = String(student.className || "");
  const yearMatch = className.match(/\b([1-6])(?:st|nd|rd|th)?\b/i);
  if (yearMatch) {
    return Number(yearMatch[1]);
  }

  return 1;
}

function normalizeStudentAnalyticsInput(student) {
  return {
    ...student,
    department: student.department || student.branch || "General",
    year: inferAcademicYear(student),
  };
}

function calculateLowMarkAnalysis(student) {
  const attendanceRate = Number(student.attendanceRate || 0);
  const averageMarks = Number(student.averageMarks || 0);
  const outstandingAmount = Number(student.outstandingAmount || 0);
  const feeStatus = normalizeFeeStatus(student.feeStatus, outstandingAmount);

  const attendanceImpact = Math.max(0, 80 - attendanceRate) * 0.7;
  const academicGapImpact = Math.max(0, 65 - averageMarks) * 0.9;
  const feeImpact = feeStatus === "pending" ? Math.min(12, 4 + outstandingAmount / 5000) : 0;

  const factorEntries = [
    {
      key: "attendance",
      label: "Attendance shortage",
      impact: Number(attendanceImpact.toFixed(1)),
      detail:
        attendanceRate < 75
          ? `Attendance is ${attendanceRate}%, which likely reduced classroom exposure and internal performance.`
          : "Attendance is not the main issue.",
    },
    {
      key: "academics",
      label: "Academic gap",
      impact: Number(academicGapImpact.toFixed(1)),
      detail:
        averageMarks < 60
          ? `Average marks are ${averageMarks}%, showing weak exam performance or preparation gaps.`
          : "Academic performance is reasonably stable.",
    },
    {
      key: "fees",
      label: "Administrative pressure",
      impact: Number(feeImpact.toFixed(1)),
      detail:
        feeStatus === "pending"
          ? "Pending fees may be interrupting focus, access, or continuity."
          : "No fee-related disruption detected.",
    },
  ].sort((a, b) => b.impact - a.impact);

  const primaryFactor = factorEntries[0];
  const secondaryFactor = factorEntries[1];
  const totalImpact = factorEntries.reduce((sum, factor) => sum + factor.impact, 0);

  let summary = "Marks look stable with no major warning sign.";
  if (averageMarks < 60 && primaryFactor.impact > 0) {
    summary = `${primaryFactor.label} appears to be the main reason for lower marks.`;
    if (secondaryFactor?.impact > 0) {
      summary += ` ${secondaryFactor.label} is the next likely contributor.`;
    }
  }

  return {
    lowMarkAnalysis: {
      summary,
      primaryCause: primaryFactor.key,
      impactScore: Math.min(100, Math.round(totalImpact)),
      factors: factorEntries,
    },
  };
}

function calculateImprovementRecommendation(student) {
  const attendanceRate = Number(student.attendanceRate || 0);
  const averageMarks = Number(student.averageMarks || 0);
  const outstandingAmount = Number(student.outstandingAmount || 0);
  const feeStatus = normalizeFeeStatus(student.feeStatus, outstandingAmount);

  const interventions = [
    {
      key: "attendance-recovery",
      label: "Attendance recovery plan",
      priorityScore: Math.max(0, 78 - attendanceRate) * 1.4,
      estimatedMarksGain: Math.max(0, Math.round((78 - attendanceRate) * 0.45)),
      reason: "Improving lecture presence should immediately increase understanding and continuity.",
    },
    {
      key: "study-support",
      label: "Study support and revision",
      priorityScore: Math.max(0, 68 - averageMarks) * 1.2,
      estimatedMarksGain: Math.max(0, Math.round((68 - averageMarks) * 0.5)),
      reason: "Focused revision and remedial practice can close subject-level gaps.",
    },
    {
      key: "fee-clearance",
      label: "Clear pending fees",
      priorityScore: feeStatus === "pending" ? 18 : 0,
      estimatedMarksGain: feeStatus === "pending" ? 4 : 0,
      reason: "Removing fee pressure can improve consistency and access.",
    },
  ].sort((a, b) => b.priorityScore - a.priorityScore);

  const bestIntervention = interventions[0];

  return {
    improvementRecommendation: {
      focus: bestIntervention.label,
      priorityScore: Math.round(bestIntervention.priorityScore),
      estimatedMarksGain: bestIntervention.estimatedMarksGain,
      reason: bestIntervention.reason,
      alternatives: interventions.slice(1),
    },
  };
}

function calculateStudentRisk(student) {
  const attendanceRate = Number(student.attendanceRate || 0);
  const averageMarks = Number(student.averageMarks || 0);
  const outstandingAmount = Number(student.outstandingAmount || 0);
  const feeStatus = normalizeFeeStatus(student.feeStatus, outstandingAmount);
  const yearWeight = Number(student.year || 1) * 2;

  const attendancePenalty = Math.max(0, 85 - attendanceRate) * 0.9;
  const marksPenalty = Math.max(0, 70 - averageMarks) * 1.1;
  const feePenalty = feeStatus === "pending" ? Math.min(25, outstandingAmount / 2000) * 4 : 0;

  const riskScore = Math.min(
    100,
    Math.round(attendancePenalty + marksPenalty + feePenalty + yearWeight)
  );

  let riskLevel = "Low";
  if (riskScore >= 70) {
    riskLevel = "High";
  } else if (riskScore >= 40) {
    riskLevel = "Medium";
  }

  return {
    riskScore,
    riskLevel,
    riskReasons: [
      attendanceRate < 75 ? "Low attendance" : null,
      averageMarks < 60 ? "Weak academic performance" : null,
      feeStatus === "pending" ? "Pending fees" : null,
    ].filter(Boolean),
  };
}

function buildStudentInsights(students) {
  const enrichedStudents = students.map((rawStudent) => {
    const student = normalizeStudentAnalyticsInput(rawStudent);
    const analytics = calculateStudentRisk(student);
    const lowMarkAnalysis = calculateLowMarkAnalysis(student);
    const improvementRecommendation = calculateImprovementRecommendation(student);

    return {
      ...student,
      feeStatus: normalizeFeeStatus(student.feeStatus, student.outstandingAmount),
      ...analytics,
      ...lowMarkAnalysis,
      ...improvementRecommendation,
    };
  });

  const sortedAtRisk = [...enrichedStudents]
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 5);

  return {
    enrichedStudents,
    summary: {
      averageAttendance: safeAverage(enrichedStudents.map((student) => student.attendanceRate || 0)),
      averageMarks: safeAverage(enrichedStudents.map((student) => student.averageMarks || 0)),
      pendingFeesCount: enrichedStudents.filter((student) => student.feeStatus === "pending").length,
      highRiskCount: enrichedStudents.filter((student) => student.riskLevel === "High").length,
      mediumRiskCount: enrichedStudents.filter((student) => student.riskLevel === "Medium").length,
      topAtRisk: sortedAtRisk,
    },
  };
}

module.exports = {
  buildStudentInsights,
  calculateStudentRisk,
  calculateLowMarkAnalysis,
  calculateImprovementRecommendation,
  normalizeStudentAnalyticsInput,
};
