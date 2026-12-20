import { Box, Center, Divider, Loader, Text, Title } from "@mantine/core";
import { useCallback, useState, useEffect } from "react";
import { getAllQuizzes } from "@services/quizzes";
import { getUserScores } from "@services/scores";
import { getContestants } from "@services/contestants";
import { getConfig } from "@services/config";
import type { Contestant } from "@data/contestants";
import type { EditableQuiz } from "@data/quizzes";
import type { UserScore } from "@data/scores";
import ScoresCard from "./components/ScoresCard";
import ConfigCard from "./components/configCard";
import ScoreboardsSection from "./components/ScoreboardsSection";
import ContestantsCard from "./components/ContestantsCard";
import QuizList from "./components/QuizList";
import QuizForm from "./components/QuizForm";
import MoleScoreCard from "./components/MoleScoreCard";

const AdminPage = () => {
  const [quizzes, setQuizzes] = useState<EditableQuiz[]>([]);
  const [userScores, setUserScores] = useState<UserScore[]>([]);
  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [currentWeek, setCurrentWeek] = useState<number>(1);
  const [season, setSeason] = useState<number>(0);
  const [showWinner, setShowWinner] = useState<boolean>(false);
  const [isClosed, setIsClosed] = useState<boolean>(false);
  const [editingQuiz, setEditingQuiz] = useState<EditableQuiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [quizRes, scoreRes, contestantRes, configRes] = await Promise.all([
        getAllQuizzes(),
        getUserScores(),
        getContestants(),
        getConfig(),
      ]);
      setQuizzes(quizRes);
      setUserScores(scoreRes);
      setContestants(contestantRes);
      setCurrentWeek(configRes.week);
      setSeason(configRes.season);
      setShowWinner(configRes.showWinner);
      setIsClosed(configRes.isClosed);
    } catch {
      setError("Kon data niet laden.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <Center mih="80vh">
        <Loader />
      </Center>
    );
  }

  const handleQuizCreated = (quiz: EditableQuiz) => {
    setQuizzes((prev) => [quiz, ...prev]);
    setEditingQuiz(null);
  };

  const handleQuizUpdated = (quiz: EditableQuiz) => {
    setQuizzes((prev) => prev.map((q) => (q.id === quiz.id ? quiz : q)));
    setEditingQuiz(null);
  };

  const handleQuizDeleted = (quizId: string) => {
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
  };

  const scoreBoard = userScores
    .filter((u) => u.role === "REGULAR")
    .map((u) => ({ ...u, score: u.score ?? 0 }));

  return (
    <Box p="2rem" maw="60rem" mx="auto">
      <Title order={2} mb="xl">
        Admin
      </Title>

      {error && (
        <Text c="red" mb="md">
          {error}
        </Text>
      )}

      <ConfigCard
        initialWeek={currentWeek}
        initialSeason={season}
        initialShowWinner={showWinner}
        initialClosed={isClosed}
        onSaved={fetchData}
        onError={setError}
      />

      <ScoreboardsSection entries={scoreBoard} />

      <ScoresCard users={userScores} onChanged={fetchData} onError={setError} />

      <ContestantsCard
        contestants={contestants}
        onChange={setContestants}
        onError={setError}
      />

      <Divider mb="xl" />

      <QuizList
        quizzes={quizzes}
        onEdit={setEditingQuiz}
        onDeleted={handleQuizDeleted}
        onError={setError}
      />

      <QuizForm
        editingQuiz={editingQuiz}
        contestants={contestants}
        onCreated={handleQuizCreated}
        onUpdated={handleQuizUpdated}
        onCancel={() => setEditingQuiz(null)}
        onError={setError}
      />

      <MoleScoreCard contestants={contestants} onApplied={fetchData} />
    </Box>
  );
};

export default AdminPage;
