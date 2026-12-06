
import { useEffect, useRef } from "react";
import {http} from "./Modules/http";

const AutomaticBackupDownloader = () => {
  const processingRef = useRef(false);

  useEffect(() => {
    const stored = localStorage.getItem("userInfo");

    if (!stored) return;

    let user;

    try {
      user = JSON.parse(stored);
    } catch {
      return;
    }

    const role = String(user?.role || "").trim().toLowerCase();

    if (role !== "admin" && role !== "power") return;

    const checkBackups = async () => {
      if (processingRef.current) return;

      processingRef.current = true;

      try {
        const response = await http().get(
          "/api/backup/automatic/pending"
        );

        const backups = response.data?.backups || [];

        for (const backup of backups) {
          try {
            const downloadResponse = await http().get(
              `/api/backup/automatic/download/${backup._id}`,
              { responseType: "blob" }
            );

            const blob = new Blob([downloadResponse.data], {
              type: "application/zip",
            });

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = backup.backupName;
            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(url);
          } catch (error) {
            console.error(
              `Failed to download backup ${backup.backupName}:`,
              error
            );
          }
        }
      } catch (error) {
        console.error("Automatic backup check failed:", error);
      } finally {
        processingRef.current = false;
      }
    };

    checkBackups();

    const interval = setInterval(checkBackups, 30000);

    return () => clearInterval(interval);
  }, []);

  return null;
};

export default AutomaticBackupDownloader;
