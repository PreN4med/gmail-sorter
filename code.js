// Gmail Sorter: labels inbox threads by category using Gmail search queries

// Some test keywords/phrases/sites
const DEFAULT_RULES = [
  { label: "Sorted/School", query: "from:(hunter.cuny.edu OR cuny.edu)" },
  {
    label: "Sorted/Jobs",
    query:
      'from:(linkedin.com OR indeed.com) OR subject:(interview OR "your application")',
  },
  {
    label: "Sorted/Receipts",
    query:
      'subject:(receipt OR invoice OR "order confirmation" OR "your order")',
  },
  { label: "Sorted/Newsletters", query: "unsubscribe" },
];

const DONE_LABEL = "SortedDone";
const OTHER_LABEL = "Sorted/Other";
const LOOKBACK = "newer_than:7d"; // last 7 days, can change
const ARCHIVE_AFTER_LABEL = false; // archive after sorted, turn on if everything is good

function getOrCreateLabel_(name) {
  return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
}

function sortInbox() {
  const done = getOrCreateLabel_(DONE_LABEL);
  const other = getOrCreateLabel_(OTHER_LABEL);

  getRules().forEach((rule) => {
    const label = getOrCreateLabel_(rule.label);
    const q = `in:inbox ${LOOKBACK} -label:${DONE_LABEL} (${rule.query})`;
    const threads = GmailApp.search(q, 0, 100);
    if (threads.length === 0) return;

    label.addToThreads(threads);
    other.removeFromThreads(threads);
    done.addToThreads(threads);
    if (ARCHIVE_AFTER_LABEL) GmailApp.moveThreadsToArchive(threads);
  });

  const leftovers = GmailApp.search(
    `in:inbox ${LOOKBACK} -label:${DONE_LABEL} -label:${OTHER_LABEL}`,
    0,
    100,
  );
  if (leftovers.length) other.addToThreads(leftovers);
}

function getRules() {
  const saved = PropertiesService.getScriptProperties().getProperty("RULES");
  return saved ? JSON.parse(saved) : DEFAULT_RULES;
}

function saveRules(rules) {
  const clean = rules
    .map((r) => ({
      label: String(r.label).trim(),
      query: String(r.query).trim(),
    }))
    .filter((r) => r.label && r.query);
  PropertiesService.getScriptProperties().setProperty(
    "RULES",
    JSON.stringify(clean),
  );
  return clean;
}

function previewRule(query) {
  return GmailApp.search(`in:inbox (${query})`, 0, 5).map((t) =>
    t.getFirstMessageSubject(),
  );
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index").setTitle(
    "Gmail Sorter Rules",
  );
}

// use to make it run automatically every 5 minutes
// 5 mins cuz googles servers run the script every 5 mins
// ONLY DO IT ONCE AT THE VERY END WHEN EVERYTHING IS GOOD
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("sortInbox").timeBased().everyMinutes(5).create();
}
