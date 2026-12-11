// Article JSON-LD for a guide page, so every guide describes itself the same way.
import { href } from './site';

export function articleSchema(
  site: URL,
  path: string,
  headline: string,
  description: string,
  published: string,
  modified: string,
) {
  const url = new URL(href(path), site).href;
  const home = new URL(href('/'), site).href;
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline,
    description,
    inLanguage: 'uk',
    datePublished: published,
    dateModified: modified,
    author: { '@id': `${home}#org` },
    publisher: { '@id': `${home}#org` },
    mainEntityOfPage: { '@id': `${url}#webpage` },
    image: new URL(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/og.png`, site).href,
  };
}
