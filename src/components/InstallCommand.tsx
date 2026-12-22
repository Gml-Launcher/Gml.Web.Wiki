import React, { useEffect, useRef } from "react";
import useIsBrowser from "@docusaurus/useIsBrowser";
import { useThemeConfig } from "@docusaurus/theme-common";
import {
  CodeBlockContextProvider,
  createCodeBlockMetadata,
  useCodeWordWrap,
} from "@docusaurus/theme-common/internal";
import CodeBlockLayout from "@theme/CodeBlock/Layout";
import { useInstallCommand } from "../hooks/use-install-command";

export default function InstallCommand({ shellCommand }: { shellCommand?: string }) {
  const command = useInstallCommand(shellCommand);
  const isBrowser = useIsBrowser();

  return <WrappedCodeBlock key={String(isBrowser)} command={command} />;
}

function WrappedCodeBlock({ command }: { command: string }) {
  const { prism } = useThemeConfig();
  const metadata = createCodeBlockMetadata({
    code: command,
    language: "bash",
    defaultLanguage: prism.defaultLanguage,
    magicComments: prism.magicComments,
    className: undefined,
    metastring: undefined,
    showLineNumbers: undefined,
    title: undefined,
  });
  const wordWrap = useCodeWordWrap();
  const { toggle } = wordWrap;
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      toggle();
    }
  }, [toggle]);

  return (
    <CodeBlockContextProvider metadata={metadata} wordWrap={wordWrap}>
      <CodeBlockLayout />
    </CodeBlockContextProvider>
  );
}
