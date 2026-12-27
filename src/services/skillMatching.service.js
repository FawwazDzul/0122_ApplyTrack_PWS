/**
 * Pencocokan skill deterministik non-AI berbasis kesamaan skill_id (FR-MATCH-01..04).
 *
 * @param {Array<{id: number, name: string, category: string}>} requiredSkills
 * @param {Array<number>} studentSkillIds
 */
const calculateSkillMatch = (requiredSkills = [], studentSkillIds = []) => {
  const sortedRequired = [...requiredSkills].sort((a, b) => a.name.localeCompare(b.name));
  const totalRequired = sortedRequired.length;

  if (totalRequired === 0) {
    return {
      is_calculable: false,
      match_percentage: null,
      message: 'Kecocokan belum dapat dihitung karena lowongan belum memiliki syarat skill.',
      total_required_skills: 0,
      matched_count: 0,
      matched_skills: [],
      missing_skills: [],
    };
  }

  const ownedSet = new Set(studentSkillIds.map((id) => Number(id)));
  const matched = [];
  const missing = [];

  for (const skill of sortedRequired) {
    const payload = {
      id: skill.id,
      name: skill.name,
      category: skill.category,
    };

    if (ownedSet.has(Number(skill.id))) {
      matched.push(payload);
    } else {
      missing.push(payload);
    }
  }

  const matchedCount = matched.length;
  const percentage = Math.round((matchedCount / totalRequired) * 100);

  return {
    is_calculable: true,
    match_percentage: percentage,
    message: null,
    total_required_skills: totalRequired,
    matched_count: matchedCount,
    matched_skills: matched,
    missing_skills: missing,
  };
};

module.exports = {
  calculateSkillMatch,
};
