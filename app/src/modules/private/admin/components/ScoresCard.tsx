import {
  ActionIcon,
  Badge,
  Button,
  Group,
  NumberInput,
  Paper,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { useState } from "react";
import { deleteScore, setScore } from "@services/scores";
import type { UserScore } from "@data/scores";

type Props = {
  users: UserScore[];
  onChanged: () => Promise<void>;
  onError: (message: string) => void;
};

const ScoresCard = ({ users, onChanged, onError }: Props) => {
  // Unsaved input per user id; absent means untouched.
  const [drafts, setDrafts] = useState<Record<string, number | string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const forget = (id: string) =>
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

  const run = async (id: string, action: () => Promise<void>) => {
    setSavingId(id);
    try {
      await action();
      await onChanged();
      forget(id);
    } catch {
      onError("Score aanpassen mislukt.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = (user: UserScore) => {
    modals.openConfirmModal({
      title: `Score van ${user.name} verwijderen?`,
      children: (
        <Text size="sm">
          {user.name} verdwijnt van het scorebord van dit seizoen.
        </Text>
      ),
      labels: { confirm: "Verwijderen", cancel: "Annuleren" },
      confirmProps: { color: "red" },
      onConfirm: () => run(user.id, () => deleteScore(user.id)),
    });
  };

  return (
    <Paper withBorder p="md" mb="xl">
      <Title order={4} mb="md">
        Scores beheren
      </Title>
      <Table.ScrollContainer minWidth={300}>
      <Table horizontalSpacing={6}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Naam</Table.Th>
            <Table.Th w={96}>Score</Table.Th>
            <Table.Th w={1} />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {users.map((user) => {
            const draft = drafts[user.id];
            const value = draft ?? user.score ?? "";
            const changed = typeof draft === "number" && draft !== user.score;

            return (
              <Table.Tr key={user.id}>
                <Table.Td>
                  <Group gap="xs">
                    {user.name}
                    {user.role === "ADMIN" && (
                      <Badge variant="light">admin</Badge>
                    )}
                  </Group>
                </Table.Td>
                <Table.Td>
                  <NumberInput
                    aria-label={`Score van ${user.name}`}
                    value={value}
                    onChange={(v) =>
                      setDrafts((prev) => ({ ...prev, [user.id]: v }))
                    }
                    min={0}
                    allowDecimal={false}
                    placeholder="geen"
                    hideControls
                    w={72}
                  />
                </Table.Td>
                <Table.Td>
                  <Group gap={6} justify="flex-end" wrap="nowrap">
                    <Button
                      size="xs"
                      disabled={!changed}
                      loading={savingId === user.id}
                      onClick={() =>
                        run(user.id, () => setScore(user, Number(draft)))
                      }
                    >
                      Opslaan
                    </Button>
                    <ActionIcon
                      color="red"
                      variant="light"
                      aria-label={`Score van ${user.name} verwijderen`}
                      disabled={user.score === null}
                      onClick={() => handleDelete(user)}
                    >
                      ×
                    </ActionIcon>
                  </Group>
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
      </Table.ScrollContainer>
    </Paper>
  );
};

export default ScoresCard;
