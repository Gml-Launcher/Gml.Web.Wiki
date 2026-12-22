import { useEffect, useState } from "react";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";

export function useInstallCommand(shellCommand = "sudo sh") {
  const { siteConfig } = useDocusaurusContext();
  const [origin, setOrigin] = useState(() => siteConfig.url.replace(/\/$/, ""));

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return `curl -fsSL ${origin}/install.sh | ${shellCommand}`;
}
