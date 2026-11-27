import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';
const src = createSimilaritySession.toString();
console.log('USES_OLD_IMPL', src.includes('pendingCompletions'));
console.log('LEN', src.length);