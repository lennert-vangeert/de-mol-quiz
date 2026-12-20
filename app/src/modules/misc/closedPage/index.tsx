import { Button, Stack, Text } from "@mantine/core";
import { signOut } from "@global/firebase/auth";
import Screen from "@common/screen";

const ClosedPage = () => (
  <Screen title="De quiz is gesloten" compact>
    <Stack align="center" gap="md">
      <Text ta="center" c="dimmed">
        De quiz is momenteel niet beschikbaar. Kom later terug.
      </Text>
      <Button variant="subtle" onClick={() => void signOut()}>
        Uitloggen
      </Button>
    </Stack>
  </Screen>
);

export default ClosedPage;
