import { Center, Text } from "@mantine/core";

const Footer = () => {
  return (
    <Center px="md" py="lg">
      <Text size="xs" c="dimmed">
        Made with ❤️ by Lennert - {new Date().getFullYear()}
      </Text>
    </Center>
  );
};

export default Footer;
