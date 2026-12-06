import {createElement as h} from 'react';

export function LegalDocument({policy}) {
  return h('article', {className: 'agry-legal-document'},
    h('header', null,
      h('h1', {tabIndex: -1}, policy.title),
      h('p', null, policy.description)
    ),
    policy.sections.map(({heading, paragraphs, links}) =>
      h('section', {key: heading},
        h('h2', null, heading),
        paragraphs.map(paragraph => h('p', {key: paragraph}, paragraph)),
        links?.length > 0 && h('ul', null,
          links.map(({label, href}) => h('li', {key: href}, h('a', {href}, label)))
        )
      )
    )
  );
}
