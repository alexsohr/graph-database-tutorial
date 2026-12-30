import foundations from './01-foundations.js';
import types from './02-types.js';
import querying from './03-querying.js';
import pgModeling from './04-pg-modeling.js';
import pgPatterns from './05-pg-patterns.js';
import pgAntipatterns from './06-pg-antipatterns.js';
import ontologies from './07-ontologies.js';
import ontologyPatterns from './08-ontology-patterns.js';
import genai from './09-genai.js';
import cloud from './10-cloud.js';
import decide from './11-decide.js';

export const chapters = [foundations, types, querying, pgModeling, pgPatterns, pgAntipatterns, ontologies, ontologyPatterns, genai, cloud, decide];
chapters.forEach((c) => c.lessons.forEach((l) => Object.defineProperty(l, 'chapter', { value: c })));
export const lessons = chapters.flatMap((c) => c.lessons);
