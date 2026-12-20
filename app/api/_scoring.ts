export type Question = {
  questionId: string;
  points?: number;
  questionType: "multiple-choice" | "open";
};

export type KeyOption = { optionText: string; isCorrect: string };

/**
 * Scores a submission. Iterates over the quiz's questions, not the submitted
 * ones, so repeating a question cannot add points twice.
 */
export const scoreAnswers = (
  questions: Question[],
  key: Record<string, KeyOption[]>,
  submitted: { questionId: string; userAnswer: string }[]
) => {
  const answers = questions.map((question) => {
    const userAnswer =
      submitted.find((a) => a.questionId === question.questionId)?.userAnswer ??
      "";
    let isCorrect = false;

    if (question.questionType === "multiple-choice") {
      const normalized = userAnswer.trim().toLowerCase();
      const matched = key[question.questionId]?.find(
        (o) => o.optionText.trim().toLowerCase() === normalized
      );
      isCorrect = matched?.isCorrect === "true";
    }

    return {
      questionId: question.questionId,
      userAnswer,
      isCorrect,
      pointsAwarded: isCorrect ? (question.points ?? 1) : 0,
    };
  });

  return {
    answers,
    totalScore: answers.reduce((sum, a) => sum + a.pointsAwarded, 0),
  };
};
