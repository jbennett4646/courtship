// Wording for profile cards when some answers may be blank.

type Answer = string | number | null | undefined;

export const joinAnswers = (...answers: Answer[]): string =>
  answers.filter((a) => a !== null && a !== undefined && a !== "").join(" • ") || "Not provided";

// [2, "brother"], [null, "sister"] -> "2 brothers". A blank is left out: it
// means the person hasn't said, not that there are none.
export const countText = (...counts: [number | null | undefined, string][]): string =>
  joinAnswers(
    ...counts.map(([n, noun]) =>
      n === null || n === undefined ? null : `${n === 0 ? "No" : n} ${noun}${n === 1 ? "" : "s"}`
    )
  );
