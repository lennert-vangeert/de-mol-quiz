/** Pure MongoDB -> Firebase mapping, so it can be tested without either. */

type Id = { toString(): string } | string;

export type MongoData = {
  users: {
    _id: Id;
    email: string;
    password: string;
    name: string;
    role?: "ADMIN" | "REGULAR";
    type?: "private" | "corporate";
    score?: number;
    scoresBySeason?: Record<string, number>;
    createdAt?: Date;
  }[];
  quizzes: {
    _id: Id;
    week: number;
    season?: number;
    questions: {
      questionId: string;
      questionText: string;
      points?: number;
      questionType: "multiple-choice" | "open";
      options?: { optionText: string; isCorrect: string }[];
      isMoleQuestion?: boolean;
    }[];
    createdAt?: Date;
    updatedAt?: Date;
  }[];
  answers: {
    _id: Id;
    quizId: Id;
    userId: Id;
    userName?: string;
    answers: {
      questionId: string;
      userAnswer: string;
      isCorrect: boolean;
      pointsAwarded: number;
    }[];
    totalScore: number;
    season?: number;
    createdAt?: Date;
  }[];
  contestants: { _id: Id; name: string; season?: number }[];
  configs: {
    week?: number;
    season?: number;
    showWinner?: boolean;
    isClosed?: boolean;
  }[];
};

export type Doc = { path: string; data: Record<string, unknown> };

export type AuthUser = {
  uid: string;
  email: string;
  displayName: string;
  passwordHash: Buffer;
  customClaims?: { admin: true };
};

const duplicates = (keys: string[]): string[] => [
  ...new Set(keys.filter((key, i) => keys.indexOf(key) !== i)),
];

export const transform = (data: MongoData, legacySeason = 1) => {
  const docs: Doc[] = [];
  const authUsers: AuthUser[] = [];
  const now = new Date();
  const userById = new Map(data.users.map((u) => [String(u._id), u]));
  const quizIds = new Set(data.quizzes.map((q) => String(q._id)));
  let legacyScores = 0;

  for (const user of data.users) {
    const uid = String(user._id);
    const email = user.email.toLowerCase();
    const role = user.role ?? "REGULAR";
    const type = user.type ?? "private";

    authUsers.push({
      uid,
      email,
      displayName: user.name,
      passwordHash: Buffer.from(user.password),
      ...(role === "ADMIN" && { customClaims: { admin: true } }),
    });
    docs.push({
      path: `users/${uid}`,
      data: {
        name: user.name,
        email,
        type,
        role,
        createdAt: user.createdAt ?? now,
      },
    });

    const seasons = { ...user.scoresBySeason };
    // Points from before seasons existed only live in `score`.
    if (user.score && seasons[legacySeason] === undefined) {
      seasons[legacySeason] = user.score;
      legacyScores++;
    }
    for (const [season, score] of Object.entries(seasons)) {
      docs.push({
        path: `scores/${season}_${uid}`,
        data: {
          season: Number(season),
          uid,
          name: user.name,
          type,
          role,
          score,
        },
      });
    }
  }

  for (const quiz of data.quizzes) {
    const id = String(quiz._id);
    const key: Record<string, { optionText: string; isCorrect: string }[]> = {};
    const questions = quiz.questions.map((q) => {
      const options = (q.options ?? []).map((o) => ({
        optionText: o.optionText,
        isCorrect: o.isCorrect,
      }));
      key[q.questionId] = options;
      return {
        questionId: q.questionId,
        questionText: q.questionText,
        points: q.points ?? 1,
        questionType: q.questionType,
        options: options.map((o) => ({ optionText: o.optionText })),
        isMoleQuestion: q.isMoleQuestion ?? false,
      };
    });
    docs.push({
      path: `quizzes/${id}`,
      data: {
        week: quiz.week,
        season: quiz.season ?? legacySeason,
        questions,
        createdAt: quiz.createdAt ?? now,
        updatedAt: quiz.updatedAt ?? now,
      },
    });
    docs.push({ path: `quizKeys/${id}`, data: { options: key } });
  }

  for (const answer of data.answers) {
    const quizId = String(answer.quizId);
    const userId = String(answer.userId);
    const id = `${quizId}_${userId}`;
    docs.push({
      path: `answers/${id}`,
      data: {
        quizId,
        userId,
        userName:
          answer.userName ?? userById.get(userId)?.name ?? "Onbekend",
        answers: answer.answers.map((a) => ({
          questionId: a.questionId,
          userAnswer: a.userAnswer,
          isCorrect: a.isCorrect,
          pointsAwarded: a.pointsAwarded,
        })),
        totalScore: answer.totalScore,
        season: answer.season ?? legacySeason,
        createdAt: answer.createdAt ?? now,
      },
    });
    docs.push({ path: `submissions/${id}`, data: { quizId, userId } });
  }

  for (const contestant of data.contestants) {
    docs.push({
      path: `contestants/${String(contestant._id)}`,
      data: {
        name: contestant.name,
        season: contestant.season ?? legacySeason,
      },
    });
  }

  const config = data.configs[0] ?? {};
  docs.push({
    path: "config/current",
    data: {
      week: config.week ?? 0,
      season: config.season ?? legacySeason,
      showWinner: config.showWinner ?? false,
      isClosed: config.isClosed ?? false,
    },
  });

  const report = {
    users: data.users.length,
    quizzes: data.quizzes.length,
    answers: data.answers.length,
    contestants: data.contestants.length,
    documentWrites: docs.length,
    withoutSeason: {
      quizzes: data.quizzes.filter((q) => q.season === undefined).length,
      answers: data.answers.filter((a) => a.season === undefined).length,
      contestants: data.contestants.filter((c) => c.season === undefined)
        .length,
    },
    legacyScores,
    orphanedAnswers: data.answers.filter(
      (a) =>
        !userById.has(String(a.userId)) || !quizIds.has(String(a.quizId))
    ).length,
    duplicateQuizWeeks: duplicates(
      data.quizzes.map((q) => `season ${q.season} week ${q.week}`)
    ),
  };

  /** Anything here would silently lose data, so importing is refused. */
  const blockers = [
    ...duplicates(authUsers.map((u) => u.email)).map(
      (email) => `Two accounts with email ${email}`
    ),
    ...duplicates(
      data.answers.map((a) => `${String(a.quizId)}_${String(a.userId)}`)
    ).map((id) => `Two answers for quiz_user ${id}`),
  ];

  return { authUsers, docs, report, blockers };
};
