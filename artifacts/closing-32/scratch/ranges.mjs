import fs from 'node:fs';

function range(file, startPat, endPat) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const s = lines.findIndex((l) => new RegExp(startPat).test(l));
  if (s < 0) return 'NF';
  for (let i = s + 1; i < lines.length; i += 1) {
    if (new RegExp(endPat).test(lines[i])) return `${s + 1}-${i + 1}`;
  }
  return `${s + 1}-EOF`;
}

const EF = 'src/web/artist-panel/exception-feed.js';
const PM = 'src/web/artist-panel/panel-model.js';
const AP = 'src/web/artist-panel/ArtistPanel.vue';
const NS = 'src/web/shell/NotificationSidebar.vue';
const out = {
  'ef.read': range(EF, 'function read\\(', '^    \\)$'),
  'ef.observe': range(EF, 'function observe', '^  }$'),
  'ef.apply': range(EF, 'function apply', '^  }$'),
  'ef.dispose': range(EF, 'function dispose', '^  }$'),
  'pm.batchResolved': range(PM, 'export function batchResolved', '^}'),
  'pm.newly': range(PM, 'export function newlyEnteredArtists', '^}'),
  'pm.order': range(PM, 'export function orderExceptionArtists', '^}'),
  'pm.openSeq': range(PM, 'export function openTodoSeq', '^}'),
  'pm.buildEntries': range(PM, 'export function buildEntries', '^}'),
  'pm.nextTarget': range(PM, 'export function nextExceptionTarget', '^}'),
  'pm.filterRows': range(PM, 'export function filterRows', '^}'),
  'pm.exceptionIdSet': range(PM, 'export function exceptionIdSet', '^}'),
  'ap.watchPanel': range(AP, '^    panel\\(\\) \\{', '^    },'),
  'ap.enter': range(AP, '^    enterException\\(\\) \\{', '^    },'),
  'ap.destroy': range(AP, '^  beforeDestroy\\(\\) \\{', '^  },'),
  'ap.mounted': range(AP, '^  mounted\\(\\) \\{', '^  },'),
  'ap.created': range(AP, '^  created\\(\\) \\{', '^  },'),
  'ap.leave': range(AP, '^    leaveException\\(notice\\) \\{', '^    },'),
  'ap.onReview': range(AP, 'onReviewChanged\\(', '^    }\\)'),
  'ap.fetch': range(AP, '^    fetchOpenItems\\(options\\) \\{', '^    },'),
  'ap.cssVars': range(AP, '^    cssVars\\(\\) \\{', '^    },'),
  'ns.check': range(NS, '^    async checkExceptionBatch', '^    },'),
  'ns.applyExc': range(NS, '^    applyExceptionCard\\(batch\\) \\{', '^    },'),
  'ns.resolve': range(NS, '^    resolveExceptionCard\\(\\) \\{', '^    },'),
  'ns.watchRev': range(NS, '^    .ui.revision.\\(\\) \\{', '^    },'),
  'ns.pick': range(NS, 'data-testid="notification-new-pick"', 'data-testid'),
  'ns.clear': range(NS, '^    clear\\(keysOrAll\\) \\{', '^    },'),
  'ns.applySim': range(NS, '^    applySimilarityCard\\(card\\) \\{', '^    },'),
  'ns.mounted': range(NS, '^  mounted\\(\\) \\{', '^  },'),
};
for (const [k, v] of Object.entries(out)) console.log(k, v);
