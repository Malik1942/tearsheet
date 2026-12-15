/** The title, description and address of each built-in sample's page. App.tsx sets the title from here as the path changes;
 *  scripts/build-seo.ts writes the same values into the HTML. The home page's own head and words are in index.html. */
import { SAMPLES } from '../fixtures/samples/index'
import { creditLine } from './brickLabels'
import { match } from './router'
import type { Brick } from './types'

export const SITE_URL = 'https://tearsheet.malikzhang.com'

export interface PageMeta { path: string; title: string; description: string }

/** The same words as index.html's <title>; seo.test.ts holds them together. */
export const HOME_TITLE = 'Tearsheet: turn photos you like into design rules and product screens'

export const sampleMeta = (b: Brick): PageMeta => ({
  path: `/brick/${b.id}`,
  title: `Design rules read from ${b.title} | Tearsheet`,
  description: `What Tearsheet read from ${b.title} (${creditLine(b)}): ${sentence(b.relations[0].rule)}`,
})

/** A rule as the model wrote it, with a capital first letter and a full stop. */
export const sentence = (rule: string): string => `${rule[0].toUpperCase()}${rule.slice(1)}`.replace(/\.?$/, '.')

/** The page's own title for a sample, the site's for every other path: a person's own photos and projects live in their browser and are never listed. */
export function titleFor(path: string): string {
  const id = match('/brick/:id', path)?.id
  const sample = SAMPLES.find(b => b.id === id)
  return sample ? sampleMeta(sample).title : HOME_TITLE
}
