
const skillAliases = {
  "dsa": "data structures",
  "data structures and algorithms": "data structures",
  "js": "javascript",
  "javascript": "javascript",
  "dbms": "database management systems",
  "database management system": "database management systems",
  "py": "python"
};

function normalizeSkill(skill) {
  const normalized = skill.trim().toLowerCase();
  return skillAliases[normalized] || normalized;
}

export function scoreStudentMatch(student, job) {
  const required = (job.requiredSkills || []).map(normalizeSkill);

  const studentSkills = (student.skills || []).map(normalizeSkill);

  // Use Gemini weights when available.
  // Otherwise, assign equal weight to every required skill.
  const weights = new Map();

  (job.skillWeights || []).forEach(({ skill, weight }) => {
    const normalizedSkill = normalizeSkill(skill);

    if (
      Number.isFinite(weight) &&
      weight >= 1 &&
      weight <= 5
    ) {
      weights.set(normalizedSkill, weight);
    }
  });

  const getWeight = (skill) => weights.get(skill) || 1;

  const matched = required.filter((skill) =>
    studentSkills.includes(skill)
  );

  const missing = required.filter((skill) =>
    !studentSkills.includes(skill)
  );

  const totalWeight = required.reduce(
    (sum, skill) => sum + getWeight(skill),
    0
  );

  const matchedWeight = matched.reduce(
    (sum, skill) => sum + getWeight(skill),
    0
  );

  const matchPercent =
    totalWeight === 0
      ? 100
      : Math.round((matchedWeight / totalWeight) * 100);

  let explanation;

  if (required.length === 0) {
    explanation = "No specific skills required for this role.";
  } else if (matched.length === required.length) {
    explanation = `Matches all ${required.length} required skills with a weighted score of ${matchPercent}%.`;
  } else if (matched.length === 0) {
    explanation = `Does not match any required skills. Total required skill weight: ${totalWeight}.`;
  } else {
    explanation =
      `Matches ${matched.length} of ${required.length} required skills ` +
      `(${matched.join(", ")}). ` +
      `Missing: ${missing.join(", ")}. ` +
      `Weighted score: ${matchPercent}%.`;
  }

  return {
    studentId: student._id,
    studentName: student.name,
    matchPercent,
    matchedSkills: matched,
    missingSkills: missing,
    explanation
  };
}

// Ranks students by weighted skill match percentage.

// Ranks students by weighted skill match percentage.
// If scores are equal, higher CGPA gets priority.

export function rankStudentsForJob(students, job) {
  const ranked = students
    .map((student, index) => ({
      ...scoreStudentMatch(student, job),
      cgpa: student.cgpa,
      originalIndex: index
    }))
    .sort((a, b) =>
      b.matchPercent - a.matchPercent ||
      (b.cgpa ?? 0) - (a.cgpa ?? 0) ||
      a.originalIndex - b.originalIndex
    );

  return ranked.map((candidate, index) => {
    const hasSameMatchScore = ranked.some(
      (other, otherIndex) =>
        otherIndex !== index &&
        other.matchPercent === candidate.matchPercent
    );

    let rankingExplanation;

    if (!hasSameMatchScore) {
      rankingExplanation = "Ranked by weighted skill-match score.";
    } else {
      const sameMatchGroup = ranked.filter(
        (other) => other.matchPercent === candidate.matchPercent
      );

      const sameCgpa = sameMatchGroup.every(
        (other) => other.cgpa === candidate.cgpa
      );

      rankingExplanation = sameCgpa
        ? "Skill-match and CGPA are tied; original order retained."
        : `Skill-match score tied; CGPA (${candidate.cgpa ?? "not available"}) used as tie-breaker.`;
    }

    const {
      cgpa,
      originalIndex,
      ...result
    } = candidate;

    return {
      ...result,
      explanation: `${result.explanation} ${rankingExplanation}`
    };
  });
}

