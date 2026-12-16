const CF_API_BASE = 'https://codeforces.com/api';
const PROBLEMSET_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

let cachedProblems = null;
let cachedAt = 0;
let inFlightProblemset = null;

async function fetchCfJson(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Codeforces API HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data.status !== 'OK') {
      throw new Error(data.comment || 'Codeforces API returned FAILED');
    }
    return data.result;
  } finally {
    clearTimeout(timer);
  }
}

export async function getProblemset() {
  const now = Date.now();
  if (cachedProblems && now - cachedAt < PROBLEMSET_TTL_MS) {
    return cachedProblems;
  }

  if (inFlightProblemset) {
    return inFlightProblemset;
  }

  inFlightProblemset = (async () => {
    try {
      const result = await fetchCfJson(`${CF_API_BASE}/problemset.problems`, 20000);
      const filtered = (result.problems || []).filter(
        (p) =>
          p.contestId &&
          p.index &&
          p.name &&
          typeof p.rating === 'number' &&
          !p.tags?.includes('*special')
      );
      cachedProblems = filtered;
      cachedAt = Date.now();
      return cachedProblems;
    } finally {
      inFlightProblemset = null;
    }
  })();

  return inFlightProblemset;
}

async function getSolvedProblemKeys(handle) {
  try {
    const submissions = await fetchCfJson(
      `${CF_API_BASE}/user.status?handle=${encodeURIComponent(handle)}&from=1&count=2000`,
      10000
    );
    const solved = new Set();
    for (const sub of submissions) {
      if (sub.verdict === 'OK' && sub.problem?.contestId && sub.problem?.index) {
        solved.add(`${sub.problem.contestId}-${sub.problem.index}`);
      }
    }
    return solved;
  } catch (err) {
    console.warn(`Could not fetch solved problems for ${handle}:`, err.message);
    return new Set();
  }
}

export async function pickDuelProblem(rating1, rating2, handle1, handle2) {
  const avgRating = (rating1 + rating2) / 2;
  const targetRating = Math.min(2800, Math.max(800, Math.round(avgRating / 100) * 100));

  const [problems, solved1, solved2] = await Promise.all([
    getProblemset(),
    getSolvedProblemKeys(handle1),
    getSolvedProblemKeys(handle2),
  ]);

  const isUnsolvedByBoth = (p) => {
    const key = `${p.contestId}-${p.index}`;
    return !solved1.has(key) && !solved2.has(key);
  };

  let candidates = problems.filter(
    (p) => Math.abs(p.rating - targetRating) <= 100 && isUnsolvedByBoth(p)
  );

  if (candidates.length === 0) {
    candidates = problems.filter(
      (p) => Math.abs(p.rating - targetRating) <= 200 && isUnsolvedByBoth(p)
    );
  }

  if (candidates.length === 0) {
    candidates = problems.filter((p) => Math.abs(p.rating - targetRating) <= 200);
  }

  if (candidates.length === 0) {
    throw new Error('No suitable Codeforces problems found');
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    contestId: chosen.contestId,
    index: chosen.index,
    name: chosen.name,
    rating: chosen.rating,
    url: `https://codeforces.com/problemset/problem/${chosen.contestId}/${chosen.index}`,
  };
}

/**
 * Checks recent Codeforces submissions for a specific duel problem since duel start.
 * Returns { acceptedSubmission, latestSubmission }.
 */
export async function checkPlayerProblemSubmissions(handle, contestId, index, sinceEpochSec) {
  const submissions = await fetchCfJson(
    `${CF_API_BASE}/user.status?handle=${encodeURIComponent(handle)}&from=1&count=15`,
    10000
  );

  const matching = submissions.filter(
    (sub) =>
      sub.problem?.contestId === contestId &&
      sub.problem?.index === index &&
      sub.creationTimeSeconds >= sinceEpochSec
  );

  if (matching.length === 0) {
    return { acceptedSubmission: null, latestSubmission: null };
  }

  const latest = matching[0];
  const latestSubmission = {
    id: latest.id,
    verdict: latest.verdict || 'TESTING',
    passedTestCount: latest.passedTestCount ?? 0,
    programmingLanguage: latest.programmingLanguage || '',
    creationTimeSeconds: latest.creationTimeSeconds,
  };

  const acceptedList = matching
    .filter((sub) => sub.verdict === 'OK')
    .sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds || a.id - b.id);

  const accepted = acceptedList[0]
    ? {
        id: acceptedList[0].id,
        creationTimeSeconds: acceptedList[0].creationTimeSeconds,
      }
    : null;

  return { acceptedSubmission: accepted, latestSubmission };
}
