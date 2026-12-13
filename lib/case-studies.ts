export const caseStudies = {
  suitbid: {
    headline: "From a tender to a cited decision.",
    question: "Which tenders deserve a bid team’s time?",
    context:
      "Before a team can bid, someone has to read the notice, find every mandatory condition and locate evidence that the firm qualifies. A missed condition can invalidate the whole bid.",
    method:
      "SuitBid screens Dutch and English notices, extracts requirements and assembles a memo. Each quotation is checked against the stored page text. A reviewer can follow the citation back to the document before approving a recommendation.",
    result:
      "On a frozen evaluation set, 99.6% of 465 citations across five memos matched the source text. Requirement extraction was the bottleneck. Three of eight labelled tenders produced no extraction.",
    limit:
      "The prototype found 28.3% of 545 labelled knock-out criteria. The project’s release threshold is 90%. Bid decisions still need a human review of the original documents.",
    resultLabel: "Knock-out recall",
    resultValue: "28.3%",
    sample: "545 labelled requirements · 8 tenders",
    artifact: "Evaluation record",
    evidence:
      "https://github.com/AlteaMaastricht/tender-copilot/blob/main/evals/results/2026-12-07_100239b.json",
    stages: [
      ["Screen", "Read the notice and decide whether it warrants a full document review."],
      ["Verify", "Pair each extracted requirement with company evidence and a page reference."],
      [
        "Review",
        "The reviewer signs off on the memo. An approved decision can produce a local CRM dry run.",
      ],
    ],
  },
  "consultancy-routing-optimizer": {
    headline: "A working day, in visiting order.",
    question: "Which visits pay for the time they take?",
    context:
      "Twenty consultants share a pool of candidate orders. Each consultant can take only eligible assignments, and travel, service and the trip back to the depot have to fit into eight hours.",
    method:
      "The C++17 solver uses simulated annealing to try swaps, insertions and removals. Threads exchange their best routes. The objective deducts labour cost from the value of the selected orders.",
    result:
      "In a 25-second run with two threads, the solver assigned 888 orders and returned €9,473.45 net profit on the course instance. An independent Python validator recomputed the objective and checked every route.",
    limit:
      "The course data is private. The repository includes a synthetic instance generator for exercising the solver and validator. The published score is a heuristic result on one instance.",
    resultLabel: "Validated net profit",
    resultValue: "€9,473.45",
    sample: "888 orders · 2 threads · 25 seconds",
    artifact: "Validation record",
    evidence:
      "https://github.com/AlteaMaastricht/consultancy-routing-optimizer/blob/main/results/README.md",
    stages: [
      ["Assign", "Select eligible orders for each consultant and choose a visiting order."],
      [
        "Search",
        "Try a route change. Annealing can accept a temporary loss while searching for a more profitable combination.",
      ],
      [
        "Validate",
        "Replay every route from the depot and back. Check the time budget, consultant eligibility, duplicate orders and net profit.",
      ],
    ],
  },
};

export type CaseSlug = keyof typeof caseStudies;
export function isCaseSlug(slug: string): slug is CaseSlug {
  return Object.hasOwn(caseStudies, slug);
}
