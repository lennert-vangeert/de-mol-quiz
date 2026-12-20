import { Button, Center, Paper, Stack, Text, TextInput } from "@mantine/core";
import * as React from "react";
import type { User } from "firebase/auth";
import { createProfile } from "@services/users";

/** Shown when registration stopped between creating the account and profile. */
const CompleteProfile = ({ user }: { user: User }) => {
  const [name, setName] = React.useState(user.displayName ?? "");
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createProfile(user.uid, name.trim(), user.email ?? "");
    } catch {
      setError("Er ging iets fout, probeer het opnieuw.");
    }
  };

  return (
    <Center mih="80vh" p="2rem">
      <Paper withBorder p="xl" maw="32rem">
        <form onSubmit={handleSubmit}>
          <Stack>
            <Text>Vul je naam in om je profiel af te werken.</Text>
            <TextInput
              label="Naam"
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
            />
            {error && <Text c="red">{error}</Text>}
            <Button type="submit" disabled={!name.trim()}>
              Opslaan
            </Button>
          </Stack>
        </form>
      </Paper>
    </Center>
  );
};

export default CompleteProfile;
