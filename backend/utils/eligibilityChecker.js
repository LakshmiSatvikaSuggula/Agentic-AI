export function checkEligibility(student, job) {
  const reasons = [];

  if (job.minCgpa !== null && job.minCgpa !== undefined) {
    if (student.cgpa === null || student.cgpa === undefined) {
      reasons.push(`CGPA is missing; this role requires at least ${job.minCgpa}`);
    } else if (student.cgpa < job.minCgpa) {
      reasons.push(`CGPA ${student.cgpa} is below required ${job.minCgpa}`);
    }
  }

  if (job.maxBacklogs !== null && job.maxBacklogs !== undefined) {
    if (student.activeBacklogs > job.maxBacklogs) {
      reasons.push(
        `Has ${student.activeBacklogs} active backlog(s), max allowed is ${job.maxBacklogs}`
      );
    }
  }

  if (job.eligibleBranches && job.eligibleBranches.length > 0) {
    if (!job.eligibleBranches.includes(student.branch)) {
      reasons.push(
        `Branch ${student.branch} not in eligible list: ${job.eligibleBranches.join(", ")}`
      );
    }
  }

  if (job.graduationYear && student.graduationYear !== job.graduationYear) {
    reasons.push(`Graduation year ${student.graduationYear ?? "missing"}; role requires ${job.graduationYear}`);
  }

  return {
    studentId: student._id,
    studentName: student.name,
    eligible: reasons.length === 0,
    reasons
  };
}

export function checkEligibilityForAll(students, job) {
  return students.map((student) => checkEligibility(student, job));
}