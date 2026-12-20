import { Alert, Box, Tabs, Title } from "@mantine/core";
import { FingerprintLoader } from "@common/fingerprint";
import classes from "./admin.module.css";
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

  if (loading) return <FingerprintLoader />;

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
    <Box py="lg" maw="56rem" mx="auto">
      <Title order={1} mb="md">
        Admin
      </Title>

      {error && (
        <Alert color="red" mb="md">
          {error}
        </Alert>
      )}

      {/* Panels stay mounted, so a half-written quiz survives switching tabs. */}
      <Tabs defaultValue="settings" classNames={{ list: classes.tabs }}>
        <Tabs.List mb="lg">
          <Tabs.Tab value="settings">Instellingen</Tabs.Tab>
          <Tabs.Tab value="scores">Scores</Tabs.Tab>
          <Tabs.Tab value="contestants">Deelnemers</Tabs.Tab>
          <Tabs.Tab value="quizzes">Quizzen</Tabs.Tab>
          <Tabs.Tab value="mole">De Mol</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="settings">
          <ConfigCard
            initialWeek={currentWeek}
            initialSeason={season}
            initialShowWinner={showWinner}
            initialClosed={isClosed}
            onSaved={fetchData}
            onError={setError}
          />
        </Tabs.Panel>

        <Tabs.Panel value="scores">
          <ScoreboardsSection entries={scoreBoard} />
          <ScoresCard
            users={userScores}
            onChanged={fetchData}
            onError={setError}
          />
        </Tabs.Panel>

        <Tabs.Panel value="contestants">
          <ContestantsCard
            contestants={contestants}
            onChange={setContestants}
            onError={setError}
          />
        </Tabs.Panel>

        <Tabs.Panel value="quizzes">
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
        </Tabs.Panel>

        <Tabs.Panel value="mole">
          <MoleScoreCard contestants={contestants} onApplied={fetchData} />
        </Tabs.Panel>
      </Tabs>
    </Box>
  );
};

export default AdminPage;
