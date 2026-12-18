import { BUSINESS_IDEAS } from '../data/brickAndMortarIdeas';
import { BRICK_AND_MORTAR_CATEGORY, IdeaResponse } from '../types';

type BusinessCategory = keyof typeof BUSINESS_IDEAS;

const businessCategories = Object.keys(BUSINESS_IDEAS) as BusinessCategory[];

export const BUSINESS_TYPES = ['All Business Types', ...businessCategories] as const;

export type BusinessType = typeof BUSINESS_TYPES[number];

const catalog = businessCategories.flatMap((type) =>
  BUSINESS_IDEAS[type].map((profile) => ({
    ...profile,
    type,
    slug: `brick-and-mortar-${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    searchText: [type, profile.name, profile.concept, profile.audience, profile.skills].join(' ').toLowerCase(),
  })),
);

export const BRICK_AND_MORTAR_COUNT = catalog.length;

export function generateBrickAndMortarIdea(
  businessType: BusinessType,
  focus: string,
  excludeNames: string[],
): IdeaResponse {
  const candidates = catalog.filter((profile) =>
    businessType === 'All Business Types' || profile.type === businessType,
  );
  const excluded = new Set(excludeNames.map((name) => name.trim().toLowerCase()));
  const unseen = candidates.filter((profile) =>
    !excluded.has(profile.slug) && !excluded.has(profile.name.toLowerCase()),
  );
  const pool = unseen.length > 0 ? unseen : candidates;

  const tokens = [...new Set(focus.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length >= 3))];
  const scored = pool.map((profile) => ({
    profile,
    score: tokens.filter((token) => profile.searchText.includes(token)).length,
  }));
  const bestScore = Math.max(...scored.map(({ score }) => score));
  const matches = scored.filter(({ score }) => score === bestScore);
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  const { profile } = matches[random % matches.length];

  return {
    slug: profile.slug,
    name: profile.name,
    category: BRICK_AND_MORTAR_CATEGORY,
    concept: profile.concept,
    platform: 'In-person business',
    target_audience: profile.audience,
    key_features: profile.steps,
    monetization: profile.revenue,
    value_proposition: profile.benefit,
    skills_to_learn: profile.skills,
    source: 'local',
  };
}
