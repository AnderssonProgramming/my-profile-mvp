import facts from './content/profile.json' with { type: 'json' }

/*
 * Facts (name, location, email, links) come from src/content/profile.json, which
 * scripts/sync-content.mjs copies from the portfolio, so the two sites can't disagree.
 * This site is the off-the-clock side: the professional story (roles, projects, CV) lives on
 * the portfolio only. All wording, in English and Spanish, is in copy.ts.
 */

/**
 * Both sites are served from one origin (anderssonprogramming.github.io), so links to the
 * portfolio are root-relative: they stay on whichever host serves both, and same-origin
 * navigation is what lets the cross-site view transition run.
 */
const PORTFOLIO_PATH = new URL(facts.links.portfolio).pathname

export const profile = {
  first: facts.person.firstName.toUpperCase(),
  last: facts.person.lastName.toUpperCase(),
  fullName: facts.person.fullName,
  location: facts.person.location,
  email: facts.person.email,
  portfolio: PORTFOLIO_PATH,
}
