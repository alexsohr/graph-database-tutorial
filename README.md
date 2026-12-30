# Graph Database Tutorial

**Graph Lab** is a free, interactive course on graph databases. It covers property graphs, ontologies, query languages and GraphRAG in 78 short lessons, with 3D diagrams that move as you step through.

Every lesson starts from a real case with a link to its source: how reporters traced the Panama Papers, why Equifax could not find its vulnerable software, how one missed server cost Knight Capital over $460 million.

It is written for software engineers, cloud architects and GenAI engineers who need to choose, model, query and run a graph in production.

**[Open the course](https://alexsohr.github.io/graph-database-tutorial/)**. Nothing to install.

![The fraud rings lesson: one shared office IP links a crowd of innocent accounts to a ring, with the step explanation and query](docs/images/shared-ip-lesson.jpg)

## Run it locally

You need Node.js 20.19 or later in the 20 line, or 22.12 and up.

```bash
git clone https://github.com/alexsohr/graph-database-tutorial.git
cd graph-database-tutorial
npm install
npm run dev
```

Open the address that Vite prints, usually `http://localhost:5173/graph-database-tutorial/`. No account, database or API key is needed.

## What you will learn

- **Decide** whether a problem needs a graph at all, and defend the answer in a design review.
- **Choose** between a property graph and RDF with an ontology, or run both.
- **Model** for the questions you must answer, and spot supernodes, generic edges and other traps early.
- **Query** with Cypher, GQL, SQL/PGQ, Gremlin and SPARQL.
- **Build** GraphRAG, text-to-query and agent memory, then evaluate and secure them.
- **Operate** a managed graph on AWS, Google Cloud, Azure or Neo4j Aura.

## Course outline

| # | Chapter | Lessons | Covers |
|---|---|---|---|
| 1 | Foundations | 4 | Nodes and edges, storage, when not to use a graph |
| 2 | Database Types | 6 | Property graphs, RDF triples, native and layered engines |
| 3 | Querying Graphs | 8 | Cypher, GQL, SQL/PGQ, Gremlin, SPARQL, query plans, algorithms |
| 4 | Graph Modeling | 7 | Questions first, intermediate nodes, constraints, refactoring |
| 5 | Modeling Patterns | 7 | Time and versions, access graphs, fraud rings, tenants |
| 6 | Anti-patterns | 7 | Supernodes, generic edges, Cartesian explosions, lock contention |
| 7 | Ontologies | 8 | RDFS, OWL, the open world, SHACL, SKOS |
| 8 | Ontology Design | 8 | Competency questions, reuse, n-ary relations, common pitfalls |
| 9 | Graphs for GenAI | 10 | Knowledge graph construction, GraphRAG, agent memory, evaluation, security |
| 10 | Graphs in the Cloud | 7 | Neptune, Spanner Graph, Fabric, partitioning, ingestion, operations |
| 11 | Decide and Defend | 6 | Property graph or RDF, proof of concept, design review, capstone |

New to graphs? Start at chapter 1. If you already use one, try chapters 5, 6 and 8. For GenAI work, read chapters 1 and 4, then 9.

## More than lessons

- **Good and bad examples.** Steps marked Avoid and Prefer show a mistake and its fix.
- **Practice.** Every lesson has a question with an explained answer.
- **Cheatsheets.** Eight reference sheets, including the same queries in five languages.
- **Challenges.** Seven architecture cases, from blast radius to agent memory, with 35 decisions.
- **Sources.** Every lesson links to its references.

Search with `Ctrl K` and move between steps with the arrow keys. Light and dark themes are included. Progress and answers stay in your browser.

| Dark theme | Cheatsheets | Challenges |
|---|---|---|
| ![The capstone lesson in the dark theme](docs/images/incident-copilot-dark.jpg) | ![The anti-patterns cheatsheet](docs/images/anti-patterns-cheatsheet.jpg) | ![The policy GraphRAG challenge](docs/images/policy-graphrag-challenge.jpg) |

## Accuracy

Product facts were checked against vendor documentation and standards in December 2026. Editions, limits and preview status change often, so confirm them before you commit to a design.

The query examples have not been run against live databases. Test them on your own engine and version. If you find a mistake, please [open an issue](https://github.com/alexsohr/graph-database-tutorial/issues) with a link to the source.

## Development

| Command | What it does |
|---|---|
| `npm run dev` | Starts the local server |
| `npm run check` | Validates lesson content, diagram layout and search titles |
| `npm run build` | Builds a static site in `dist/`, with one HTML page per lesson and a sitemap |
| `npm run preview` | Serves the built site locally |

The app is plain JavaScript, SVG and CSS, built with Vite.

```text
src/
  course/         one file per chapter, plus cheatsheets and challenges
  scene.js        diagram engine
  around.js       places the wider graph around a lesson's story
  main.js         routing, search and events
  render.js       HTML shared by the app and the built pages
  pages.js        home, practice, cheatsheet, challenge and progress pages
  style.css       design tokens and layout
scripts/
  check.mjs       content validator
  prerender.mjs   writes the page for each address
```

To change a lesson, edit its chapter file in `src/course/`, then run `npm run check`. Chapter order is set in `src/course/index.js`. Each lesson needs a `real` field: a documented case and its source. The data in the diagrams is illustrative. An optional `around` field adds the wider graph as small discs, one line per hub (`hub: neighbour, <neighbour`, where `<` means the link points at the hub); see the top of `src/around.js`. Each page needs a search title and description in `src/course/seo.js`, which also holds the site address: change `SITE` there to host the course somewhere else. Every push to `main` checks, builds and publishes the site.

## Credits

The layout and step-by-step lesson format are inspired by [Algo Lab](https://byte-sized-algorithms.vercel.app/) by Dilum Sanjaya. Fonts are Inter and JetBrains Mono.

## License

Released under the [MIT License](LICENSE): use, change and share it, and keep the copyright notice.

© 2026 [Alex Sohrabkhani](https://www.linkedin.com/in/sohrabkhani/)
