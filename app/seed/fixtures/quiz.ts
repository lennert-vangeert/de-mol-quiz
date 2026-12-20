export const SEASON = 1;
export const WEEK = 1;

export const CONTESTANTS = ["Sarah", "Jens", "Fatima", "Lucas"];

export const QUESTIONS = [
  {
    questionId: "q-mole",
    questionText: "Wie is volgens jou de mol?",
    points: 3,
    questionType: "multiple-choice",
    options: CONTESTANTS,
    correct: null,
    isMoleQuestion: true,
  },
  {
    questionId: "q-money",
    questionText: "Wie verloor het meeste geld?",
    points: 1,
    questionType: "multiple-choice",
    options: CONTESTANTS,
    correct: "Jens",
    isMoleQuestion: false,
  },
] as const;
