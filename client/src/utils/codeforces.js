/**
 * Returns display title and Tailwind color classes for a Codeforces rating.
 */
export function getCodeforcesRank(rating) {
  if (typeof rating !== 'number') {
    return { title: 'Unrated', colorClass: 'text-base-content/70' };
  }
  if (rating < 1200) return { title: 'Newbie', colorClass: 'text-gray-400' };
  if (rating < 1400) return { title: 'Pupil', colorClass: 'text-green-500' };
  if (rating < 1600) return { title: 'Specialist', colorClass: 'text-cyan-500' };
  if (rating < 1900) return { title: 'Expert', colorClass: 'text-blue-500' };
  if (rating < 2100) return { title: 'Candidate Master', colorClass: 'text-purple-500' };
  if (rating < 2400) return { title: 'Master', colorClass: 'text-orange-400' };
  return { title: 'Grandmaster', colorClass: 'text-red-500' };
}
