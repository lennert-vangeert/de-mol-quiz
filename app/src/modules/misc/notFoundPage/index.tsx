import Head from "@global/head";
import { useTranslation } from "react-i18next";
import Screen from "@common/screen";

const NotFoundPage = () => {
  const { t } = useTranslation();
  return (
    <>
      <Head title={t('404 - Not Found')} description={t('This page was not found')} />
      <Screen title={t('404 - Not Found')} />
    </>
  );
};

export default NotFoundPage;
