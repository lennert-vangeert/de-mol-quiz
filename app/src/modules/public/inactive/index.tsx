import { Text } from "@mantine/core";
import Screen from "@common/screen";

const InactivePage = () => (
  <Screen title={'De "De Mol" quiz is momenteel inactief.'}>
    <Text ta="center" c="dimmed">
      De quiz is op dit moment niet beschikbaar. Komt later terug wanneer het
      nieuwe seizoen van start gaat!
    </Text>
  </Screen>
);

export default InactivePage;
