import { Anchor, Center, Paper, Table, Text, Title } from "@mantine/core";
import * as React from "react";
import Head from "@global/head";
import { getScoreBoard } from "@services/scores";
import { getConfig } from "@services/config";
import { useAuth } from "@global/firebase/useAuth";
import type { ScoreEntry } from "@data/scores";
import { logger } from "@global/utils/logger";
import { FingerprintLoader } from "@common/fingerprint";
import FinaleLamps from "./components/FinaleLamps";
import classes from "./scoreBoard.module.css";

const ScoreBoardPage = () => {
  const { profile } = useAuth();
  const type = profile?.type;
  const [scoreBoard, setScoreBoard] = React.useState<ScoreEntry[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const [showWinner, setShowWinner] = React.useState(false);

  // Fetch logic memoized
  const fetchScoreBoard = React.useCallback(async () => {
    if (!type) return;
    try {
      setLoading(true);
      setError(null);
      const [response, config] = await Promise.all([
        getScoreBoard(type),
        getConfig(),
      ]);
      setScoreBoard(response);
      setShowWinner(config.showWinner);
    } catch (err) {
      logger.error("Failed to fetch scoreboard", {
        error: err instanceof Error ? err.message : String(err),
      });
      setError("Er ging iets fout, probeer het opnieuw.");
    } finally {
      setLoading(false);
    }
  }, [type]);

  // Run fetch on mount
  React.useEffect(() => {
    fetchScoreBoard();
  }, [fetchScoreBoard]);

  // Filter out anonymous or current-user entries
  const visibleEntries = React.useMemo(
    () =>
      scoreBoard.filter(
        (entry) => entry.name && entry.name !== "Lennert Van Geert"
      ),
    [scoreBoard]
  );

  // Sort by score descending
  const sortedEntries = React.useMemo(
    () => [...visibleEntries].sort((a, b) => b.score - a.score),
    [visibleEntries]
  );

  // Build rows once unless dependencies change, using dense ranking
  const rows = React.useMemo(() => {
    let lastScore: number | null = null;
    let currentRank = 0;

    return sortedEntries.map((entry) => {
      if (entry.score !== lastScore) {
        currentRank += 1;
        lastScore = entry.score;
      }

      return (
        <Table.Tr key={entry.id} data-rank={currentRank}>
          <Table.Td className={classes.rank}>{currentRank}</Table.Td>
          <Table.Td className={classes.name}>{entry.name}</Table.Td>
          <Table.Td className={classes.score}>{entry.score}</Table.Td>
        </Table.Tr>
      );
    });
  }, [sortedEntries]);

  const showFinale = showWinner && !loading && sortedEntries.length > 0;

  // If API error
  if (error) {
    return (
      <>
        <Head title="Scorebord" description="Bekijk de hoogste scores" />
        <Center mih="60vh" py="xl">
          <Paper withBorder p="xl" w="100%" maw="32rem">
            <Text mb="sm">{error}</Text>
            <Anchor component="button" onClick={() => window.location.reload()}>
              Refresh
            </Anchor>
          </Paper>
        </Center>
      </>
    );
  }

  return (
    <>
      <Head
        title="Scorebord"
        description="Bekijk de hoogste scores"
        SEODisabled
      />
      <div className={classes.page}>
        <Title order={1} ta="center" mb="lg">
          Scorebord
        </Title>

        {loading && <FingerprintLoader />}

        {showFinale && <FinaleLamps entries={sortedEntries} />}

        {!loading && sortedEntries.length > 0 && (
          <Paper withBorder p="xs">
            <Table className={classes.table}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th />
                  <Table.Th>Naam</Table.Th>
                  <Table.Th ta="right">Score</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>{rows}</Table.Tbody>
            </Table>
          </Paper>
        )}

        {!loading && sortedEntries.length === 0 && (
          <Text ta="center" c="dimmed">
            Er zijn nog geen scores.
          </Text>
        )}
      </div>
    </>
  );
};

export default ScoreBoardPage;
