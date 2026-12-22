"use client";

import { useLanguage } from "./LanguageProvider";

export default function Translate({ id, values, as: Element = "span", elementId, ...props }) {
  const { t } = useLanguage();
  return <Element {...props} id={elementId}>{t(id, values)}</Element>;
}
